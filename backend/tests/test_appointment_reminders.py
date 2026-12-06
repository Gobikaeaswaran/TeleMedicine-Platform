from datetime import date, datetime, timedelta
from typing import List, Optional

import pytest
from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.appointments.routes import (
    book_appointment_directly,
    cancel_appointment,
    complete_appointment,
    lock_appointment_slot,
    reschedule_appointment,
)
from app.auth.routes import register
from app.automation.service import process_due_jobs
from app.config import settings
from app.database.session import Base
from app.doctors.routes import search_doctors
from app.models.all_models import (
    Appointment,
    AppointmentStatus,
    AutomationJob,
    AutomationJobStatus,
    ConsultationMode,
    Doctor,
    DoctorVerificationStatus,
    Gender,
    Notification,
    NotificationChannel,
    NotificationStatus,
    Speciality,
    User,
    UserRole,
)
from app.notifications.routes import get_my_notification, list_my_notifications, mark_notification_read
from app.notifications.service import (
    DeliveryResult,
    EmailGatewayProvider,
    SMSGatewayProvider,
    configure_notification_providers,
)
from app.payments.routes import create_payment_order, verify_payment
from app.schemas.all_schemas import (
    AppointmentRescheduleRequest,
    AppointmentResponse,
    PaymentOrderCreate,
    PaymentVerifyRequest,
    SlotLockRequest,
    UserCreate,
)


class SpyEmailProvider(EmailGatewayProvider):
    name = "spy_mock_email"

    def __init__(self) -> None:
        self.sent: List[dict] = []
        self.fail_next_for: Optional[str] = None
        self.fail_always_for: Optional[str] = None

    async def send_email(self, to_email: str, subject: str, body: str, recipient=None, notification=None) -> DeliveryResult:
        if self.fail_always_for == to_email:
            return DeliveryResult(success=False, provider_name=self.name, error_message="Simulated permanent error", retryable=False)
        if self.fail_next_for == to_email:
            self.fail_next_for = None
            return DeliveryResult(success=False, provider_name=self.name, error_message="Temporary SMTP timeout", retryable=True)
        self.sent.append({"to": to_email, "subject": subject, "body": body})
        return DeliveryResult(success=True, provider_name=self.name, provider_message_id=f"spy-em-{len(self.sent)}")


class SpySMSProvider(SMSGatewayProvider):
    name = "spy_mock_sms"

    def __init__(self) -> None:
        self.sent: List[dict] = []
        self.fail_next_for: Optional[str] = None

    async def send_sms(self, to_phone: str, message: str, recipient=None, notification=None) -> DeliveryResult:
        if self.fail_next_for == to_phone:
            self.fail_next_for = None
            return DeliveryResult(success=False, provider_name=self.name, error_message="Temporary SMS gateway 503", retryable=True)
        self.sent.append({"to": to_phone, "message": message})
        return DeliveryResult(success=True, provider_name=self.name, provider_message_id=f"spy-sms-{len(self.sent)}")


@pytest.fixture
async def async_db(monkeypatch):
    monkeypatch.setattr(settings, "ENABLE_MOCK_PAYMENT", True)
    monkeypatch.setattr(settings, "NOTIFICATION_RETRY_DELAY_SECONDS", 1)
    monkeypatch.setattr(settings, "NOTIFICATION_MAX_ATTEMPTS", 3)

    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    Session = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)
    async with Session() as session:
        yield session
    configure_notification_providers(None, None)
    await engine.dispose()


async def _register_patient_and_doctor(db: AsyncSession):
    pat_token = await register(
        UserCreate(
            full_name="Priya Kannan",
            email="priya.patient@example.com",
            phone_number="+91 98765 43210",
            password="password123",
            role=UserRole.PATIENT,
            date_of_birth=date(1994, 5, 12),
            height_cm=162.0,
            weight_kg=58.0,
        ),
        db=db,
    )
    doc_token = await register(
        UserCreate(
            full_name="Dr. Rajesh Sharma",
            email="rajesh.doctor@example.com",
            phone_number="+91 91234 56789",
            password="password123",
            role=UserRole.DOCTOR,
            date_of_birth=date(1980, 2, 20),
            gender=Gender.MALE,
            qualifications="MBBS, MD (Internal Medicine)",
            passed_out_year=2006,
        ),
        db=db,
    )

    spec = Speciality(name="General Medicine", code="GENMED", description="General care")
    db.add(spec)
    await db.flush()

    pat_user = (await db.execute(select(User).filter(User.id == pat_token["user_id"]))).scalars().first()
    doc_user = (await db.execute(select(User).filter(User.id == doc_token["user_id"]))).scalars().first()
    doctor = (await db.execute(select(Doctor).filter(Doctor.user_id == doc_user.id))).scalars().first()
    doctor.verification_status = DoctorVerificationStatus.VERIFIED
    doctor.speciality_id = spec.id
    doc_user.is_verified = True
    await db.commit()
    return pat_user, doc_user, doctor


@pytest.mark.asyncio
async def test_full_booking_and_24h_1h_reminders_for_patient_and_doctor(async_db: AsyncSession):
    email_spy = SpyEmailProvider()
    sms_spy = SpySMSProvider()
    configure_notification_providers(email_spy, sms_spy)

    pat_user, doc_user, doctor = await _register_patient_and_doctor(async_db)

    visit_dt = datetime.utcnow() + timedelta(hours=30)
    locked = await lock_appointment_slot(
        SlotLockRequest(
            doctor_id=doctor.id,
            appointment_date=visit_dt.strftime("%Y-%m-%d"),
            start_time=visit_dt.strftime("%H:%M"),
            end_time=(visit_dt + timedelta(minutes=30)).strftime("%H:%M"),
            consultation_mode=ConsultationMode.VIDEO,
            patient_notes="Mild fever (must not leak to email/SMS)",
        ),
        current_user=pat_user,
        db=async_db,
    )
    order = await create_payment_order(PaymentOrderCreate(appointment_id=locked.id), current_user=pat_user, db=async_db)
    confirmed = await verify_payment(
        PaymentVerifyRequest(
            appointment_id=locked.id,
            razorpay_order_id=order.order_id,
            razorpay_payment_id="pay_test_123",
            razorpay_signature="sig_test_123",
        ),
        current_user=pat_user,
        db=async_db,
    )
    assert confirmed.status == AppointmentStatus.CONFIRMED

    # Verify booking confirmation sent immediately via email & SMS to BOTH registered contacts
    assert {e["to"] for e in email_spy.sent} == {"priya.patient@example.com", "rajesh.doctor@example.com"}
    assert {s["to"] for s in sms_spy.sent} == {"+919876543210", "+919123456789"}
    assert all("Mild fever" not in e["body"] for e in email_spy.sent)
    assert all("Mild fever" not in s["message"] for s in sms_spy.sent)

    # Privacy check: AppointmentResponse must NOT expose other party's phone or email
    serialized = AppointmentResponse.model_validate(confirmed).model_dump()
    assert "email" not in (serialized["doctor"]["user"] or {})
    assert "phone_number" not in (serialized["doctor"]["user"] or {})
    assert "email" not in (serialized["patient"]["user"] or {})
    assert "phone_number" not in (serialized["patient"]["user"] or {})

    # Verify 24h, 1h, 5m automation jobs were scheduled
    jobs = (await async_db.execute(select(AutomationJob).filter(AutomationJob.entity_id == locked.id))).scalars().all()
    assert {j.job_type for j in jobs} == {"slot_expiry", "apt_reminder_24h", "apt_reminder_1h", "apt_reminder_5m"}

    # Trigger 24-hour reminder stage
    email_spy.sent.clear()
    sms_spy.sent.clear()
    await process_due_jobs(async_db, now=visit_dt - timedelta(hours=23, minutes=55))
    assert len(email_spy.sent) == 2
    assert len(sms_spy.sent) == 2
    assert any(e["subject"] == "Your Telemedicine Appointment Reminder" and e["to"] == "priya.patient@example.com" for e in email_spy.sent)
    assert any(e["subject"] == "Upcoming Patient Appointment" and e["to"] == "rajesh.doctor@example.com" for e in email_spy.sent)

    # Trigger 1-hour final reminder stage
    email_spy.sent.clear()
    sms_spy.sent.clear()
    await process_due_jobs(async_db, now=visit_dt - timedelta(minutes=55))
    assert len(email_spy.sent) == 2
    assert len(sms_spy.sent) == 2


@pytest.mark.asyncio
async def test_reschedule_and_cancellation_and_completion_stop_old_reminders(async_db: AsyncSession):
    email_spy = SpyEmailProvider()
    sms_spy = SpySMSProvider()
    configure_notification_providers(email_spy, sms_spy)

    pat_user, doc_user, doctor = await _register_patient_and_doctor(async_db)
    visit_dt = datetime.utcnow() + timedelta(hours=40)
    apt = await book_appointment_directly(
        SlotLockRequest(
            doctor_id=doctor.id,
            appointment_date=visit_dt.strftime("%Y-%m-%d"),
            start_time=visit_dt.strftime("%H:%M"),
            end_time=(visit_dt + timedelta(minutes=30)).strftime("%H:%M"),
            consultation_mode=ConsultationMode.IN_PERSON,
        ),
        current_user=pat_user,
        db=async_db,
    )

    email_spy.sent.clear()
    sms_spy.sent.clear()

    # Reschedule to +50h
    new_dt = datetime.utcnow() + timedelta(hours=50)
    rescheduled = await reschedule_appointment(
        apt.id,
        AppointmentRescheduleRequest(
            appointment_date=new_dt.strftime("%Y-%m-%d"),
            start_time=new_dt.strftime("%H:%M"),
            end_time=(new_dt + timedelta(minutes=30)).strftime("%H:%M"),
        ),
        current_user=pat_user,
        db=async_db,
    )
    assert rescheduled.reschedule_count == 1
    assert len(email_spy.sent) == 2
    assert len(sms_spy.sent) == 2

    # Old v0 jobs should be CANCELLED, new v1 jobs should be SCHEDULED
    all_jobs = (await async_db.execute(select(AutomationJob).filter(AutomationJob.entity_id == apt.id))).scalars().all()
    cancelled_jobs = [j for j in all_jobs if j.status == AutomationJobStatus.CANCELLED]
    scheduled_jobs = [j for j in all_jobs if j.status == AutomationJobStatus.SCHEDULED]
    assert len(cancelled_jobs) == 3
    assert len(scheduled_jobs) == 3

    # Cancel appointment -> stops pending v1 jobs and notifies both patient & doctor
    email_spy.sent.clear()
    sms_spy.sent.clear()
    await cancel_appointment(apt.id, current_user=pat_user, db=async_db)
    assert len(email_spy.sent) == 2
    assert len(sms_spy.sent) == 2

    rem_scheduled = (
        await async_db.execute(
            select(AutomationJob).filter(
                AutomationJob.entity_id == apt.id,
                AutomationJob.status == AutomationJobStatus.SCHEDULED,
            )
        )
    ).scalars().all()
    assert len(rem_scheduled) == 0

    # Completed appointment stops pending reminders
    apt2_dt = datetime.utcnow() + timedelta(hours=36)
    apt2 = await book_appointment_directly(
        SlotLockRequest(
            doctor_id=doctor.id,
            appointment_date=apt2_dt.strftime("%Y-%m-%d"),
            start_time=apt2_dt.strftime("%H:%M"),
            end_time=(apt2_dt + timedelta(minutes=30)).strftime("%H:%M"),
        ),
        current_user=pat_user,
        db=async_db,
    )
    await complete_appointment(apt2.id, current_user=doc_user, db=async_db)
    apt2_scheduled = (
        await async_db.execute(
            select(AutomationJob).filter(
                AutomationJob.entity_id == apt2.id,
                AutomationJob.status == AutomationJobStatus.SCHEDULED,
            )
        )
    ).scalars().all()
    assert len(apt2_scheduled) == 0


@pytest.mark.asyncio
async def test_retry_failed_notifications_without_duplicates_and_invalid_contact(async_db: AsyncSession):
    email_spy = SpyEmailProvider()
    sms_spy = SpySMSProvider()
    configure_notification_providers(email_spy, sms_spy)

    pat_user, doc_user, doctor = await _register_patient_and_doctor(async_db)

    # Simulate transient failure on first patient email & SMS attempt
    email_spy.fail_next_for = "priya.patient@example.com"
    sms_spy.fail_next_for = "+919876543210"

    visit_dt = datetime.utcnow() + timedelta(hours=30)
    apt = await book_appointment_directly(
        SlotLockRequest(
            doctor_id=doctor.id,
            appointment_date=visit_dt.strftime("%Y-%m-%d"),
            start_time=visit_dt.strftime("%H:%M"),
            end_time=(visit_dt + timedelta(minutes=30)).strftime("%H:%M"),
        ),
        current_user=pat_user,
        db=async_db,
    )

    pat_records = (
        await async_db.execute(
            select(Notification).filter(
                Notification.user_id == pat_user.id,
                Notification.appointment_id == apt.id,
                Notification.channel.in_([NotificationChannel.EMAIL, NotificationChannel.SMS]),
            )
        )
    ).scalars().all()
    assert len(pat_records) == 2
    assert all(r.status == NotificationStatus.FAILED for r in pat_records)
    assert all(r.attempt_count == 1 for r in pat_records)

    # Retry due failed records -> same 2 rows updated to SENT, NO duplicate rows created
    await process_due_jobs(async_db, now=datetime.utcnow() + timedelta(seconds=5))
    pat_records_after = (
        await async_db.execute(
            select(Notification).filter(
                Notification.user_id == pat_user.id,
                Notification.appointment_id == apt.id,
                Notification.channel.in_([NotificationChannel.EMAIL, NotificationChannel.SMS]),
            )
        )
    ).scalars().all()
    assert len(pat_records_after) == 2
    assert all(r.status == NotificationStatus.SENT for r in pat_records_after)
    assert all(r.attempt_count == 2 for r in pat_records_after)

    # Registration rejects invalid phone numbers
    with pytest.raises(ValidationError):
        UserCreate(
            full_name="Invalid Phone",
            email="badphone@example.com",
            phone_number="not-a-phone",
            password="password123",
            role=UserRole.PATIENT,
            date_of_birth=date(1995, 1, 1),
            height_cm=170,
            weight_kg=70,
        )

    # If a DB record has corrupted phone number, SMS fails gracefully while Email & Doctor still deliver
    pat_user.phone_number = "bad-phone"
    await async_db.commit()
    apt2_dt = datetime.utcnow() + timedelta(hours=40)
    apt2 = await book_appointment_directly(
        SlotLockRequest(
            doctor_id=doctor.id,
            appointment_date=apt2_dt.strftime("%Y-%m-%d"),
            start_time=apt2_dt.strftime("%H:%M"),
            end_time=(apt2_dt + timedelta(minutes=30)).strftime("%H:%M"),
        ),
        current_user=pat_user,
        db=async_db,
    )
    pat2_sms = (
        await async_db.execute(
            select(Notification).filter(
                Notification.user_id == pat_user.id,
                Notification.appointment_id == apt2.id,
                Notification.channel == NotificationChannel.SMS,
            )
        )
    ).scalars().first()
    doc2_sms = (
        await async_db.execute(
            select(Notification).filter(
                Notification.user_id == doc_user.id,
                Notification.appointment_id == apt2.id,
                Notification.channel == NotificationChannel.SMS,
            )
        )
    ).scalars().first()
    assert pat2_sms.status == NotificationStatus.FAILED
    assert "Invalid" in (pat2_sms.error_message or "")
    assert doc2_sms.status == NotificationStatus.SENT


@pytest.mark.asyncio
async def test_dashboard_notifications_and_unauthorized_access_blocked(async_db: AsyncSession):
    configure_notification_providers(SpyEmailProvider(), SpySMSProvider())
    pat_user, doc_user, doctor = await _register_patient_and_doctor(async_db)

    visit_dt = datetime.utcnow() + timedelta(hours=30)
    await book_appointment_directly(
        SlotLockRequest(
            doctor_id=doctor.id,
            appointment_date=visit_dt.strftime("%Y-%m-%d"),
            start_time=visit_dt.strftime("%H:%M"),
            end_time=(visit_dt + timedelta(minutes=30)).strftime("%H:%M"),
        ),
        current_user=pat_user,
        db=async_db,
    )

    pat_notifs = await list_my_notifications(unread_only=False, channel="all", current_user=pat_user, db=async_db)
    doc_notifs = await list_my_notifications(unread_only=False, channel="all", current_user=doc_user, db=async_db)
    assert len(pat_notifs) == 3  # in_app + email + sms
    assert len(doc_notifs) == 3

    # Doctor cannot view or mark patient's notification as read
    with pytest.raises(HTTPException) as err_read:
        await get_my_notification(pat_notifs[0].id, current_user=doc_user, db=async_db)
    assert err_read.value.status_code == 403

    with pytest.raises(HTTPException) as err_patch:
        await mark_notification_read(pat_notifs[0].id, current_user=doc_user, db=async_db)
    assert err_patch.value.status_code == 403

    # Search doctors public listing does not expose phone/email
    public_docs = await search_doctors(db=async_db)
    assert len(public_docs) == 1
    from app.schemas.all_schemas import DoctorPublicResponse
    dumped = DoctorPublicResponse.model_validate(public_docs[0]).model_dump()
    assert "email" not in (dumped["user"] or {})
    assert "phone_number" not in (dumped["user"] or {})

