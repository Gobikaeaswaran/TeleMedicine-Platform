import asyncio
import logging
import re
import smtplib
import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta
from email.message import EmailMessage
from typing import Any, Dict, Iterable, Optional, Set, Tuple

import httpx
from fastapi import WebSocket
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.config import settings
from app.models.all_models import (
    Appointment,
    AppointmentStatus,
    ConsultationMode,
    Notification,
    NotificationChannel,
    NotificationPreference,
    NotificationStatus,
    User,
)

logger = logging.getLogger("telemed.notifications")

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
PHONE_CLEAN_REGEX = re.compile(r"[\s\-().]+")
PHONE_VALID_REGEX = re.compile(r"^\+?\d{10,15}$")


@dataclass
class DeliveryResult:
    success: bool
    provider_name: str
    provider_message_id: Optional[str] = None
    error_message: Optional[str] = None
    retryable: bool = True


def is_valid_email(email: Optional[str]) -> bool:
    return bool(email and isinstance(email, str) and EMAIL_REGEX.match(email.strip()))


def validate_and_normalize_phone(phone: Optional[str]) -> Optional[str]:
    if not phone or not isinstance(phone, str):
        return None
    cleaned = PHONE_CLEAN_REGEX.sub("", phone.strip())
    if PHONE_VALID_REGEX.match(cleaned):
        return cleaned
    return None


def format_doctor_name(raw_name: Optional[str]) -> str:
    name = (raw_name or "Doctor").strip()
    if re.match(r"^dr\.?\s+", name, flags=re.IGNORECASE):
        return name
    return f"Dr. {name}"


def format_doctor_surname_or_name(raw_name: Optional[str]) -> str:
    name = (raw_name or "Doctor").strip()
    return re.sub(r"^dr\.?\s+", "", name, flags=re.IGNORECASE).strip() or "Doctor"


def format_consultation_type(mode: Optional[ConsultationMode]) -> str:
    if mode == ConsultationMode.IN_PERSON:
        return "In-person"
    return "Online"


class NotificationProvider:
    async def send(self, recipient: User, notification: Notification) -> bool:
        raise NotImplementedError


class EmailGatewayProvider:
    name = "mock_email"

    async def send_email(
        self,
        to_email: str,
        subject: str,
        body: str,
        recipient: Optional[User] = None,
        notification: Optional[Notification] = None,
    ) -> DeliveryResult:
        raise NotImplementedError


class SMSGatewayProvider:
    name = "mock_sms"

    async def send_sms(
        self,
        to_phone: str,
        message: str,
        recipient: Optional[User] = None,
        notification: Optional[Notification] = None,
    ) -> DeliveryResult:
        raise NotImplementedError


class MockEmailProvider(EmailGatewayProvider):
    name = "mock_email"

    async def send_email(
        self,
        to_email: str,
        subject: str,
        body: str,
        recipient: Optional[User] = None,
        notification: Optional[Notification] = None,
    ) -> DeliveryResult:
        msg_id = f"mock-email-{uuid.uuid4().hex[:12]}"
        logger.info(
            "[EMAIL:%s] to=%s user_id=%s subject=%r ref=%s",
            self.name,
            to_email,
            recipient.id if recipient else None,
            subject,
            msg_id,
        )
        return DeliveryResult(success=True, provider_name=self.name, provider_message_id=msg_id)


class SMTPProvider(NotificationProvider, EmailGatewayProvider):
    name = "smtp"

    def _send_sync(self, to_email: str, subject: str, body: str) -> str:
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = settings.SMTP_FROM_EMAIL
        msg["To"] = to_email
        msg_id = f"<{uuid.uuid4().hex}@telemedcare.local>"
        msg["Message-ID"] = msg_id
        msg.set_content(body)

        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
            if settings.SMTP_USE_TLS:
                server.starttls()
            if settings.SMTP_USER and settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)
        return msg_id

    async def send_email(
        self,
        to_email: str,
        subject: str,
        body: str,
        recipient: Optional[User] = None,
        notification: Optional[Notification] = None,
    ) -> DeliveryResult:
        if not settings.SMTP_HOST:
            return DeliveryResult(
                success=False,
                provider_name=self.name,
                error_message="SMTP_HOST is not configured",
                retryable=False,
            )
        try:
            msg_id = await asyncio.to_thread(self._send_sync, to_email, subject, body)
            return DeliveryResult(success=True, provider_name=self.name, provider_message_id=msg_id)
        except smtplib.SMTPRecipientsRefused as exc:
            return DeliveryResult(
                success=False,
                provider_name=self.name,
                error_message=f"Recipient refused: {exc}",
                retryable=False,
            )
        except Exception as exc:
            return DeliveryResult(
                success=False,
                provider_name=self.name,
                error_message=str(exc),
                retryable=True,
            )

    async def send(self, recipient: User, notification: Notification) -> bool:
        res = await self.send_email(
            recipient.email,
            notification.title,
            notification.body,
            recipient=recipient,
            notification=notification,
        )
        return res.success


class MockSMSProvider(SMSGatewayProvider):
    name = "mock_sms"

    async def send_sms(
        self,
        to_phone: str,
        message: str,
        recipient: Optional[User] = None,
        notification: Optional[Notification] = None,
    ) -> DeliveryResult:
        msg_id = f"mock-sms-{uuid.uuid4().hex[:12]}"
        masked_phone = f"***{to_phone[-4:]}" if len(to_phone) >= 4 else "***"
        logger.info(
            "[SMS:%s] to=%s user_id=%s ref=%s",
            self.name,
            masked_phone,
            recipient.id if recipient else None,
            msg_id,
        )
        return DeliveryResult(success=True, provider_name=self.name, provider_message_id=msg_id)


class TwilioSMSProvider(SMSGatewayProvider):
    name = "twilio"

    async def send_sms(
        self,
        to_phone: str,
        message: str,
        recipient: Optional[User] = None,
        notification: Optional[Notification] = None,
    ) -> DeliveryResult:
        sid = settings.TWILIO_ACCOUNT_SID
        token = settings.TWILIO_AUTH_TOKEN
        from_num = settings.TWILIO_FROM_NUMBER
        if not (sid and token and from_num):
            return DeliveryResult(
                success=False,
                provider_name=self.name,
                error_message="Twilio credentials are not configured in environment variables",
                retryable=False,
            )

        url = f"https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json"
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(
                    url,
                    auth=(sid, token),
                    data={"To": to_phone, "From": from_num, "Body": message},
                )
            if 200 <= response.status_code < 300:
                data = response.json()
                return DeliveryResult(
                    success=True,
                    provider_name=self.name,
                    provider_message_id=data.get("sid"),
                )
            retryable = response.status_code >= 500 or response.status_code == 429
            return DeliveryResult(
                success=False,
                provider_name=self.name,
                error_message=f"Twilio HTTP {response.status_code}: {response.text[:200]}",
                retryable=retryable,
            )
        except Exception as exc:
            return DeliveryResult(
                success=False,
                provider_name=self.name,
                error_message=str(exc),
                retryable=True,
            )


class MockConsoleProvider(NotificationProvider):
    async def send(self, recipient: User, notification: Notification) -> bool:
        logger.info(
            "[NOTIFICATION:%s] to=%s (%s) title=%r",
            notification.channel.value,
            recipient.email,
            recipient.id,
            notification.title,
        )
        return True


class NotificationConnectionManager:
    def __init__(self) -> None:
        self._connections: Dict[str, Set[WebSocket]] = {}

    async def connect(self, user_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self._connections.setdefault(user_id, set()).add(websocket)

    def disconnect(self, user_id: str, websocket: WebSocket) -> None:
        sockets = self._connections.get(user_id)
        if not sockets:
            return
        sockets.discard(websocket)
        if not sockets:
            self._connections.pop(user_id, None)

    async def push_to_user(self, user_id: str, payload: Dict[str, Any]) -> None:
        sockets = list(self._connections.get(user_id, ()))
        for ws in sockets:
            try:
                await ws.send_json(payload)
            except Exception:
                self.disconnect(user_id, ws)


connection_manager = NotificationConnectionManager()

_custom_email_provider: Optional[EmailGatewayProvider] = None
_custom_sms_provider: Optional[SMSGatewayProvider] = None


def configure_notification_providers(
    email_provider: Optional[EmailGatewayProvider] = None,
    sms_provider: Optional[SMSGatewayProvider] = None,
) -> None:
    """Override email/SMS providers (e.g. with test doubles in automated tests)."""
    global _custom_email_provider, _custom_sms_provider
    _custom_email_provider = email_provider
    _custom_sms_provider = sms_provider


def _get_email_provider() -> EmailGatewayProvider:
    if _custom_email_provider is not None:
        return _custom_email_provider
    provider_mode = (settings.EMAIL_PROVIDER or settings.NOTIFICATION_PROVIDER or "mock").lower()
    if provider_mode == "smtp" and settings.SMTP_HOST:
        return SMTPProvider()
    return MockEmailProvider()


def _get_sms_provider() -> SMSGatewayProvider:
    if _custom_sms_provider is not None:
        return _custom_sms_provider
    provider_mode = (settings.SMS_PROVIDER or "mock").lower()
    if provider_mode == "twilio" and settings.TWILIO_ACCOUNT_SID:
        return TwilioSMSProvider()
    return MockSMSProvider()


def _get_external_provider() -> NotificationProvider:
    if settings.NOTIFICATION_PROVIDER.lower() == "smtp" and settings.SMTP_HOST:
        return SMTPProvider()
    return MockConsoleProvider()


async def get_or_create_preferences(db: AsyncSession, user_id: str) -> NotificationPreference:
    res = await db.execute(
        select(NotificationPreference).filter(NotificationPreference.user_id == user_id)
    )
    pref = res.scalars().first()
    if not pref:
        pref = NotificationPreference(user_id=user_id, in_app_enabled=True, email_enabled=True, sms_enabled=True)
        db.add(pref)
        await db.flush()
    return pref


def serialize_notification(notif: Notification) -> Dict[str, Any]:
    return {
        "id": notif.id,
        "user_id": notif.user_id,
        "recipient_role": notif.recipient_role,
        "appointment_id": notif.appointment_id,
        "notification_type": notif.notification_type,
        "reminder_stage": notif.reminder_stage,
        "channel": notif.channel.value,
        "title": notif.title,
        "body": notif.body,
        "action_url": notif.action_url,
        "metadata_json": notif.metadata_json,
        "status": notif.status.value,
        "provider_name": notif.provider_name,
        "provider_message_id": notif.provider_message_id,
        "attempt_count": notif.attempt_count,
        "next_retry_at": notif.next_retry_at.isoformat() if notif.next_retry_at else None,
        "error_message": notif.error_message,
        "sent_at": notif.sent_at.isoformat() if notif.sent_at else None,
        "failed_at": notif.failed_at.isoformat() if notif.failed_at else None,
        "read_at": notif.read_at.isoformat() if notif.read_at else None,
        "created_at": notif.created_at.isoformat() if notif.created_at else datetime.utcnow().isoformat(),
    }


async def _find_existing_by_idempotency(
    db: AsyncSession,
    idempotency_key: Optional[str],
) -> Optional[Notification]:
    if not idempotency_key:
        return None
    res = await db.execute(
        select(Notification).filter(Notification.idempotency_key == idempotency_key)
    )
    return res.scalars().first()


async def _deliver_email_record(
    user: User,
    notif: Notification,
    now: Optional[datetime] = None,
) -> None:
    timestamp = now or datetime.utcnow()
    notif.attempt_count += 1
    if not is_valid_email(user.email):
        notif.status = NotificationStatus.FAILED
        notif.provider_name = "validation"
        notif.error_message = "Invalid or missing registered email address"
        notif.failed_at = timestamp
        notif.next_retry_at = None
        logger.warning("Email notification skipped for user %s: invalid registered email", user.id)
        return

    provider = _get_email_provider()
    try:
        result = await provider.send_email(
            user.email.strip(),
            notif.title,
            notif.body,
            recipient=user,
            notification=notif,
        )
    except Exception as exc:
        logger.warning("Email notification delivery error for user %s: %s", user.id, exc)
        result = DeliveryResult(
            success=False,
            provider_name=getattr(provider, "name", "email"),
            error_message=str(exc),
            retryable=True,
        )

    notif.provider_name = result.provider_name
    if result.success:
        notif.status = NotificationStatus.SENT
        notif.provider_message_id = result.provider_message_id
        notif.sent_at = timestamp
        notif.error_message = None
        notif.next_retry_at = None
    else:
        notif.status = NotificationStatus.FAILED
        notif.failed_at = timestamp
        notif.error_message = result.error_message or "Email delivery failed"
        if result.retryable and notif.attempt_count < settings.NOTIFICATION_MAX_ATTEMPTS:
            notif.next_retry_at = timestamp + timedelta(seconds=settings.NOTIFICATION_RETRY_DELAY_SECONDS)
        else:
            notif.next_retry_at = None
        logger.warning(
            "Email notification %s failed (attempt %d/%d): %s",
            notif.id,
            notif.attempt_count,
            settings.NOTIFICATION_MAX_ATTEMPTS,
            notif.error_message,
        )


async def _deliver_sms_record(
    user: User,
    notif: Notification,
    now: Optional[datetime] = None,
) -> None:
    timestamp = now or datetime.utcnow()
    notif.attempt_count += 1
    normalized_phone = validate_and_normalize_phone(user.phone_number)
    if not normalized_phone:
        notif.status = NotificationStatus.FAILED
        notif.provider_name = "validation"
        notif.error_message = "Invalid or missing registered phone number"
        notif.failed_at = timestamp
        notif.next_retry_at = None
        logger.warning("SMS notification skipped for user %s: invalid registered phone number", user.id)
        return

    provider = _get_sms_provider()
    try:
        result = await provider.send_sms(
            normalized_phone,
            notif.body,
            recipient=user,
            notification=notif,
        )
    except Exception as exc:
        logger.warning("SMS notification delivery error for user %s: %s", user.id, exc)
        result = DeliveryResult(
            success=False,
            provider_name=getattr(provider, "name", "sms"),
            error_message=str(exc),
            retryable=True,
        )

    notif.provider_name = result.provider_name
    if result.success:
        notif.status = NotificationStatus.SENT
        notif.provider_message_id = result.provider_message_id
        notif.sent_at = timestamp
        notif.error_message = None
        notif.next_retry_at = None
    else:
        notif.status = NotificationStatus.FAILED
        notif.failed_at = timestamp
        notif.error_message = result.error_message or "SMS delivery failed"
        if result.retryable and notif.attempt_count < settings.NOTIFICATION_MAX_ATTEMPTS:
            notif.next_retry_at = timestamp + timedelta(seconds=settings.NOTIFICATION_RETRY_DELAY_SECONDS)
        else:
            notif.next_retry_at = None
        logger.warning(
            "SMS notification %s failed (attempt %d/%d): %s",
            notif.id,
            notif.attempt_count,
            settings.NOTIFICATION_MAX_ATTEMPTS,
            notif.error_message,
        )


async def create_and_dispatch_notification(
    db: AsyncSession,
    user_id: str,
    notification_type: str,
    title: str,
    body: str,
    action_url: Optional[str] = None,
    metadata: Optional[Dict[str, Any]] = None,
    commit: bool = False,
    *,
    appointment_id: Optional[str] = None,
    reminder_stage: Optional[str] = None,
    idempotency_prefix: Optional[str] = None,
    channels: Optional[Iterable[str]] = None,
    email_subject: Optional[str] = None,
    email_body: Optional[str] = None,
    sms_body: Optional[str] = None,
) -> Optional[Notification]:
    user_res = await db.execute(select(User).filter(User.id == user_id))
    user = user_res.scalars().first()
    if not user:
        return None

    prefs = await get_or_create_preferences(db, user_id)
    recipient_role = user.role.value if getattr(user, "role", None) else None
    requested_channels = tuple(channels) if channels is not None else ("in_app", "email")
    now = datetime.utcnow()
    created_in_app: Optional[Notification] = None

    if "in_app" in requested_channels and prefs.in_app_enabled:
        idem_key = f"{idempotency_prefix}:in_app" if idempotency_prefix else None
        existing = await _find_existing_by_idempotency(db, idem_key)
        if existing:
            created_in_app = existing
        else:
            created_in_app = Notification(
                user_id=user_id,
                recipient_role=recipient_role,
                appointment_id=appointment_id,
                notification_type=notification_type,
                reminder_stage=reminder_stage,
                idempotency_key=idem_key,
                channel=NotificationChannel.IN_APP,
                title=title,
                body=body,
                action_url=action_url,
                metadata_json=metadata,
                status=NotificationStatus.SENT,
                provider_name="in_app",
                attempt_count=1,
                sent_at=now,
            )
            db.add(created_in_app)
            await db.flush()

    if "email" in requested_channels and prefs.email_enabled:
        idem_key = f"{idempotency_prefix}:email" if idempotency_prefix else None
        existing_email = await _find_existing_by_idempotency(db, idem_key)
        if not existing_email:
            email_notif = Notification(
                user_id=user_id,
                recipient_role=recipient_role,
                appointment_id=appointment_id,
                notification_type=notification_type,
                reminder_stage=reminder_stage,
                idempotency_key=idem_key,
                channel=NotificationChannel.EMAIL,
                title=email_subject or title,
                body=email_body or body,
                action_url=action_url,
                metadata_json=metadata,
                status=NotificationStatus.PENDING,
            )
            db.add(email_notif)
            await db.flush()
            await _deliver_email_record(user, email_notif, now=now)

    if "sms" in requested_channels and prefs.sms_enabled:
        idem_key = f"{idempotency_prefix}:sms" if idempotency_prefix else None
        existing_sms = await _find_existing_by_idempotency(db, idem_key)
        if not existing_sms:
            sms_notif = Notification(
                user_id=user_id,
                recipient_role=recipient_role,
                appointment_id=appointment_id,
                notification_type=notification_type,
                reminder_stage=reminder_stage,
                idempotency_key=idem_key,
                channel=NotificationChannel.SMS,
                title=title,
                body=sms_body or body,
                action_url=action_url,
                metadata_json=metadata,
                status=NotificationStatus.PENDING,
            )
            db.add(sms_notif)
            await db.flush()
            await _deliver_sms_record(user, sms_notif, now=now)

    if commit:
        await db.commit()
        if created_in_app:
            await db.refresh(created_in_app)

    if created_in_app:
        await connection_manager.push_to_user(
            user_id,
            {
                "event": "notification.created",
                "notification": serialize_notification(created_in_app),
            },
        )

    return created_in_app


async def process_notification_retries(db: AsyncSession, now: Optional[datetime] = None) -> int:
    current_time = now or datetime.utcnow()
    res = await db.execute(
        select(Notification).filter(
            Notification.channel.in_([NotificationChannel.EMAIL, NotificationChannel.SMS]),
            Notification.status == NotificationStatus.FAILED,
            Notification.next_retry_at.is_not(None),
            Notification.next_retry_at <= current_time,
            Notification.attempt_count < settings.NOTIFICATION_MAX_ATTEMPTS,
        )
        .order_by(Notification.next_retry_at.asc())
        .limit(50)
    )
    failed_records = res.scalars().all()
    retried = 0

    for notif in failed_records:
        if notif.appointment_id and notif.reminder_stage in ("24h_before", "1h_before", "5m_before"):
            apt_res = await db.execute(
                select(Appointment).filter(Appointment.id == notif.appointment_id)
            )
            apt = apt_res.scalars().first()
            if apt and apt.status in (AppointmentStatus.CANCELLED, AppointmentStatus.COMPLETED):
                notif.next_retry_at = None
                continue

        user_res = await db.execute(select(User).filter(User.id == notif.user_id))
        user = user_res.scalars().first()
        if not user:
            notif.next_retry_at = None
            continue

        if notif.channel == NotificationChannel.EMAIL:
            await _deliver_email_record(user, notif, now=current_time)
        elif notif.channel == NotificationChannel.SMS:
            await _deliver_sms_record(user, notif, now=current_time)
        retried += 1

    return retried


async def cancel_pending_retries_for_appointment(db: AsyncSession, appointment_id: str) -> int:
    res = await db.execute(
        select(Notification).filter(
            Notification.appointment_id == appointment_id,
            Notification.next_retry_at.is_not(None),
        )
    )
    cleared = 0
    for notif in res.scalars().all():
        notif.next_retry_at = None
        cleared += 1
    return cleared


def _build_appointment_messages(
    appointment: Appointment,
    stage: str,
    patient_name: str,
    doctor_raw_name: str,
    old_schedule: Optional[Tuple[str, str]] = None,
) -> Dict[str, Dict[str, str]]:
    apt_date = appointment.appointment_date
    apt_time = appointment.start_time
    consult_type = format_consultation_type(appointment.consultation_mode)
    status_label = appointment.status.value.replace("_", " ").title() if appointment.status else "Confirmed"
    doc_display = format_doctor_name(doctor_raw_name)
    doc_bare = format_doctor_surname_or_name(doctor_raw_name)

    if stage == "booking_confirmation":
        return {
            "patient": {
                "notification_type": "appointment.confirmed",
                "title": "Appointment Confirmed",
                "body": (
                    f"Your {consult_type.lower()} appointment with {doc_display} is confirmed for "
                    f"{apt_date} at {apt_time}."
                ),
                "email_subject": "Your Telemedicine Appointment Reminder",
                "email_body": (
                    f"Dear {patient_name},\n\n"
                    f"Your appointment with {doc_display} has been confirmed.\n\n"
                    f"- Date: {apt_date}\n"
                    f"- Time: {apt_time}\n"
                    f"- Consultation: {consult_type}\n"
                    f"- Appointment ID: {appointment.id}\n"
                    f"- Status: {status_label}\n\n"
                    "Please be ready before your scheduled appointment.\n\n"
                    "Thank you for using our Telemedicine Platform."
                ),
                "sms_body": (
                    f"Hello {patient_name}, your appointment with {doc_display} is confirmed for "
                    f"{apt_date} at {apt_time} ({consult_type}). Please be ready."
                ),
            },
            "doctor": {
                "notification_type": "appointment.booked",
                "title": "New Appointment Confirmed",
                "body": (
                    f"New {consult_type.lower()} appointment with {patient_name} scheduled on "
                    f"{apt_date} at {apt_time}."
                ),
                "email_subject": "Upcoming Patient Appointment",
                "email_body": (
                    f"Dear {doc_display},\n\n"
                    "You have a new confirmed patient appointment.\n\n"
                    f"- Patient: {patient_name}\n"
                    f"- Date: {apt_date}\n"
                    f"- Time: {apt_time}\n"
                    f"- Consultation: {consult_type}\n"
                    f"- Appointment ID: {appointment.id}\n"
                    f"- Status: {status_label}\n\n"
                    "Please be available at the scheduled time.\n\n"
                    "Thank you."
                ),
                "sms_body": (
                    f"Hello {doc_display}, you have an upcoming appointment with {patient_name} on "
                    f"{apt_date} at {apt_time}."
                ),
            },
        }

    if stage in ("24h_before", "1h_before"):
        lead_text = "24 hours" if stage == "24h_before" else "1 hour"
        notif_type = "apt_reminder_24h" if stage == "24h_before" else "apt_reminder_1h"
        return {
            "patient": {
                "notification_type": notif_type,
                "title": f"Appointment Reminder ({lead_text})",
                "body": (
                    f"Reminder: Your {consult_type.lower()} appointment with {doc_display} is scheduled "
                    f"for {apt_date} at {apt_time} (in {lead_text})."
                ),
                "email_subject": "Your Telemedicine Appointment Reminder",
                "email_body": (
                    f"Dear {patient_name},\n\n"
                    f"This is a reminder that your appointment with Dr. {doc_bare} is scheduled for:\n\n"
                    f"- Date: {apt_date}\n"
                    f"- Time: {apt_time}\n"
                    f"- Consultation: {consult_type}\n\n"
                    "Please be ready before your scheduled appointment.\n\n"
                    "Thank you for using our Telemedicine Platform."
                ),
                "sms_body": (
                    f"Hello {patient_name}, your appointment with Dr. {doc_bare} is scheduled for "
                    f"{apt_date} at {apt_time}. Please be ready."
                ),
            },
            "doctor": {
                "notification_type": notif_type,
                "title": f"Upcoming Patient Appointment ({lead_text})",
                "body": (
                    f"Reminder: Upcoming {consult_type.lower()} appointment with {patient_name} on "
                    f"{apt_date} at {apt_time} (in {lead_text})."
                ),
                "email_subject": "Upcoming Patient Appointment",
                "email_body": (
                    f"Dear Dr. {doc_bare},\n\n"
                    "You have an upcoming patient appointment.\n\n"
                    f"- Patient: {patient_name}\n"
                    f"- Date: {apt_date}\n"
                    f"- Time: {apt_time}\n"
                    f"- Consultation: {consult_type}\n\n"
                    "Please be available at the scheduled time.\n\n"
                    "Thank you."
                ),
                "sms_body": (
                    f"Hello Dr. {doc_bare}, you have an upcoming appointment with {patient_name} on "
                    f"{apt_date} at {apt_time}."
                ),
            },
        }

    if stage == "rescheduled":
        prev_desc = f" from {old_schedule[0]} at {old_schedule[1]}" if old_schedule else ""
        return {
            "patient": {
                "notification_type": "appointment.rescheduled",
                "title": "Appointment Rescheduled",
                "body": (
                    f"Your {consult_type.lower()} appointment with {doc_display} was rescheduled{prev_desc} "
                    f"to {apt_date} at {apt_time}."
                ),
                "email_subject": "Your Telemedicine Appointment Has Been Rescheduled",
                "email_body": (
                    f"Dear {patient_name},\n\n"
                    f"Your appointment with {doc_display} has been rescheduled{prev_desc} to:\n\n"
                    f"- New Date: {apt_date}\n"
                    f"- New Time: {apt_time}\n"
                    f"- Consultation: {consult_type}\n"
                    f"- Appointment ID: {appointment.id}\n\n"
                    "Previous reminders have been replaced with updated reminders for your new schedule.\n\n"
                    "Thank you for using our Telemedicine Platform."
                ),
                "sms_body": (
                    f"Hello {patient_name}, your appointment with {doc_display} has been rescheduled to "
                    f"{apt_date} at {apt_time}. Please be ready."
                ),
            },
            "doctor": {
                "notification_type": "appointment.rescheduled",
                "title": "Patient Appointment Rescheduled",
                "body": (
                    f"Your appointment with {patient_name} was rescheduled{prev_desc} to "
                    f"{apt_date} at {apt_time}."
                ),
                "email_subject": "Appointment Schedule Updated",
                "email_body": (
                    f"Dear {doc_display},\n\n"
                    f"An appointment with {patient_name} has been rescheduled{prev_desc}.\n\n"
                    f"- New Date: {apt_date}\n"
                    f"- New Time: {apt_time}\n"
                    f"- Consultation: {consult_type}\n"
                    f"- Appointment ID: {appointment.id}\n\n"
                    "Please note the updated schedule.\n\n"
                    "Thank you."
                ),
                "sms_body": (
                    f"Hello {doc_display}, your appointment with {patient_name} has been rescheduled to "
                    f"{apt_date} at {apt_time}."
                ),
            },
        }

    # cancelled
    return {
        "patient": {
            "notification_type": "appointment.cancelled",
            "title": "Appointment Cancelled",
            "body": (
                f"Your {consult_type.lower()} appointment with {doc_display} on {apt_date} "
                f"at {apt_time} has been cancelled."
            ),
            "email_subject": "Telemedicine Appointment Cancelled",
            "email_body": (
                f"Dear {patient_name},\n\n"
                f"Your appointment with {doc_display} scheduled for {apt_date} at {apt_time} "
                f"({consult_type}) has been cancelled. Pending reminders for this booking have been stopped.\n\n"
                "Thank you for using our Telemedicine Platform."
            ),
            "sms_body": (
                f"Hello {patient_name}, your appointment with {doc_display} on {apt_date} at "
                f"{apt_time} has been cancelled."
            ),
        },
        "doctor": {
            "notification_type": "appointment.cancelled",
            "title": "Patient Appointment Cancelled",
            "body": (
                f"The {consult_type.lower()} appointment with {patient_name} scheduled on "
                f"{apt_date} at {apt_time} has been cancelled."
            ),
            "email_subject": "Patient Appointment Cancelled",
            "email_body": (
                f"Dear {doc_display},\n\n"
                f"The appointment with {patient_name} scheduled for {apt_date} at {apt_time} "
                f"({consult_type}) has been cancelled. Scheduled reminders have been stopped.\n\n"
                "Thank you."
            ),
            "sms_body": (
                f"Hello {doc_display}, your appointment with {patient_name} on {apt_date} at "
                f"{apt_time} has been cancelled."
            ),
        },
    }


async def dispatch_appointment_notifications(
    db: AsyncSession,
    appointment: Appointment,
    stage: str,
    old_schedule: Optional[Tuple[str, str]] = None,
    reschedule_version: Optional[int] = None,
    channels: Tuple[str, ...] = ("in_app", "email", "sms"),
) -> None:
    """
    Dispatch notifications independently to BOTH the patient and the assigned doctor
    using their registered email and phone numbers stored in the database.
    """
    patient_user = appointment.patient.user if appointment.patient else None
    doctor_user = appointment.doctor.user if appointment.doctor else None
    patient_name = patient_user.full_name if patient_user else "Patient"
    doctor_raw_name = doctor_user.full_name if doctor_user else "Doctor"

    version = reschedule_version if reschedule_version is not None else getattr(appointment, "reschedule_count", 0)
    templates = _build_appointment_messages(
        appointment=appointment,
        stage=stage,
        patient_name=patient_name,
        doctor_raw_name=doctor_raw_name,
        old_schedule=old_schedule,
    )
    consult_type = format_consultation_type(appointment.consultation_mode)
    base_meta = {
        "appointment_id": appointment.id,
        "appointment_date": appointment.appointment_date,
        "appointment_time": appointment.start_time,
        "consultation_type": consult_type,
        "reminder_stage": stage,
        "reschedule_version": version,
    }

    if appointment.patient and appointment.patient.user_id:
        tpl = templates["patient"]
        try:
            await create_and_dispatch_notification(
                db=db,
                user_id=appointment.patient.user_id,
                notification_type=tpl["notification_type"],
                title=tpl["title"],
                body=tpl["body"],
                action_url="/patient/appointments",
                metadata={**base_meta, "doctor_name": format_doctor_name(doctor_raw_name)},
                appointment_id=appointment.id,
                reminder_stage=stage,
                idempotency_prefix=f"apt:{appointment.id}:v{version}:{stage}:patient",
                channels=channels,
                email_subject=tpl["email_subject"],
                email_body=tpl["email_body"],
                sms_body=tpl["sms_body"],
            )
        except Exception as exc:
            logger.exception("Failed dispatching %s notification to patient for apt %s: %s", stage, appointment.id, exc)

    if appointment.doctor and appointment.doctor.user_id:
        tpl = templates["doctor"]
        try:
            await create_and_dispatch_notification(
                db=db,
                user_id=appointment.doctor.user_id,
                notification_type=tpl["notification_type"],
                title=tpl["title"],
                body=tpl["body"],
                action_url="/doctor/dashboard",
                metadata={**base_meta, "patient_name": patient_name},
                appointment_id=appointment.id,
                reminder_stage=stage,
                idempotency_prefix=f"apt:{appointment.id}:v{version}:{stage}:doctor",
                channels=channels,
                email_subject=tpl["email_subject"],
                email_body=tpl["email_body"],
                sms_body=tpl["sms_body"],
            )
        except Exception as exc:
            logger.exception("Failed dispatching %s notification to doctor for apt %s: %s", stage, appointment.id, exc)
