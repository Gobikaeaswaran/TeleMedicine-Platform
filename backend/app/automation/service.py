import asyncio
import logging
from datetime import datetime, timedelta
from typing import Any, Dict, Iterable, Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.config import settings
from app.database.session import AsyncSessionLocal
from app.models.all_models import (
    Appointment,
    AppointmentStatus,
    AuditLog,
    AutomationJob,
    AutomationJobStatus,
    Doctor,
    Patient,
    Prescription,
)
from app.notifications.service import (
    create_and_dispatch_notification,
    dispatch_appointment_notifications,
    process_notification_retries,
)

logger = logging.getLogger("telemed.automation")


async def schedule_job(
    db: AsyncSession,
    job_type: str,
    entity_type: str,
    entity_id: str,
    run_at: datetime,
    idempotency_key: str,
    payload: Optional[Dict[str, Any]] = None,
) -> AutomationJob:
    existing_res = await db.execute(
        select(AutomationJob).filter(AutomationJob.idempotency_key == idempotency_key)
    )
    existing = existing_res.scalars().first()
    if existing:
        if existing.status == AutomationJobStatus.CANCELLED:
            existing.status = AutomationJobStatus.SCHEDULED
            existing.run_at = run_at
            existing.payload_json = payload
            existing.last_error = None
        return existing

    job = AutomationJob(
        job_type=job_type,
        entity_type=entity_type,
        entity_id=entity_id,
        idempotency_key=idempotency_key,
        payload_json=payload,
        run_at=run_at,
        status=AutomationJobStatus.SCHEDULED,
    )
    db.add(job)
    await db.flush()
    return job


async def cancel_jobs_for_entity(
    db: AsyncSession,
    entity_type: str,
    entity_id: str,
    job_types: Optional[Iterable[str]] = None,
) -> int:
    stmt = select(AutomationJob).filter(
        AutomationJob.entity_type == entity_type,
        AutomationJob.entity_id == entity_id,
        AutomationJob.status == AutomationJobStatus.SCHEDULED,
    )
    if job_types:
        stmt = stmt.filter(AutomationJob.job_type.in_(list(job_types)))

    res = await db.execute(stmt)
    cancelled = 0
    for job in res.scalars().all():
        job.status = AutomationJobStatus.CANCELLED
        cancelled += 1
    return cancelled


def _parse_appointment_datetime(appointment_date: str, start_time: str) -> Optional[datetime]:
    try:
        return datetime.strptime(f"{appointment_date} {start_time}", "%Y-%m-%d %H:%M")
    except ValueError:
        return None


async def schedule_appointment_reminders(
    db: AsyncSession,
    appointment: Appointment,
    now: Optional[datetime] = None,
) -> None:
    visit_dt = _parse_appointment_datetime(appointment.appointment_date, appointment.start_time)
    if not visit_dt:
        return

    reference_now = now or datetime.utcnow()
    version = getattr(appointment, "reschedule_count", 0) or 0
    offsets = [
        ("apt_reminder_24h", timedelta(hours=24), "24 hours", "24h_before"),
        ("apt_reminder_1h", timedelta(hours=1), "1 hour", "1h_before"),
        ("apt_reminder_5m", timedelta(minutes=5), "5 minutes", "5m_before"),
    ]
    for job_type, delta, label, stage in offsets:
        run_at = visit_dt - delta
        if run_at > reference_now:
            idem_key = (
                f"{job_type}:{appointment.id}"
                if version == 0
                else f"{job_type}:{appointment.id}:v{version}"
            )
            await schedule_job(
                db=db,
                job_type=job_type,
                entity_type="Appointment",
                entity_id=appointment.id,
                run_at=run_at,
                idempotency_key=idem_key,
                payload={"lead_label": label, "stage": stage, "reschedule_version": version},
            )


async def _handle_slot_expiry(db: AsyncSession, job: AutomationJob) -> None:
    res = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.patient),
            selectinload(Appointment.doctor).selectinload(Doctor.user),
        )
        .filter(Appointment.id == job.entity_id)
    )
    appointment = res.scalars().first()
    if not appointment or appointment.status != AppointmentStatus.PENDING_PAYMENT:
        return

    appointment.status = AppointmentStatus.CANCELLED
    db.add(
        AuditLog(
            user_id=appointment.patient.user_id if appointment.patient else None,
            action="SLOT_LOCK_EXPIRED",
            entity_type="Appointment",
            entity_id=appointment.id,
            details="5-minute payment window elapsed; slot automatically released.",
        )
    )

    if appointment.patient:
        doctor_name = appointment.doctor.user.full_name if appointment.doctor and appointment.doctor.user else "the specialist"
        await create_and_dispatch_notification(
            db=db,
            user_id=appointment.patient.user_id,
            notification_type="appointment.slot_expired",
            title="Slot reservation expired",
            body=(
                f"Your temporary hold for {doctor_name} on {appointment.appointment_date} "
                f"at {appointment.start_time} expired before payment was completed."
            ),
            action_url="/patient/find-doctors",
            metadata={"appointment_id": appointment.id},
        )


async def _handle_appointment_reminder(db: AsyncSession, job: AutomationJob) -> None:
    res = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.patient).selectinload(Patient.user),
            selectinload(Appointment.doctor).selectinload(Doctor.user),
        )
        .filter(Appointment.id == job.entity_id)
    )
    appointment = res.scalars().first()
    if not appointment or appointment.status not in (
        AppointmentStatus.CONFIRMED,
        AppointmentStatus.RESCHEDULED,
    ):
        return

    payload = job.payload_json or {}
    reschedule_version = payload.get("reschedule_version", getattr(appointment, "reschedule_count", 0))
    if job.job_type == "apt_reminder_24h":
        await dispatch_appointment_notifications(
            db=db,
            appointment=appointment,
            stage="24h_before",
            reschedule_version=reschedule_version,
            channels=("in_app", "email", "sms"),
        )
        return
    if job.job_type == "apt_reminder_1h":
        await dispatch_appointment_notifications(
            db=db,
            appointment=appointment,
            stage="1h_before",
            reschedule_version=reschedule_version,
            channels=("in_app", "email", "sms"),
        )
        return

    lead_label = payload.get("lead_label", "5 minutes")
    doctor_name = appointment.doctor.user.full_name if appointment.doctor and appointment.doctor.user else "your doctor"
    patient_name = appointment.patient.user.full_name if appointment.patient and appointment.patient.user else "your patient"

    if appointment.patient:
        await create_and_dispatch_notification(
            db=db,
            user_id=appointment.patient.user_id,
            notification_type=job.job_type,
            title=f"Consultation starts in {lead_label}",
            body=(
                f"Reminder: Your consultation with {doctor_name} is scheduled for "
                f"{appointment.appointment_date} at {appointment.start_time}."
            ),
            action_url=f"/consultation/{appointment.id}",
            metadata={"appointment_id": appointment.id},
            appointment_id=appointment.id,
            reminder_stage="5m_before",
            idempotency_prefix=f"apt:{appointment.id}:v{reschedule_version}:5m_before:patient",
            channels=("in_app",),
        )

    if appointment.doctor:
        await create_and_dispatch_notification(
            db=db,
            user_id=appointment.doctor.user_id,
            notification_type=job.job_type,
            title=f"Upcoming patient consultation in {lead_label}",
            body=(
                f"Reminder: Consultation with {patient_name} at "
                f"{appointment.start_time} on {appointment.appointment_date}."
            ),
            action_url=f"/consultation/{appointment.id}",
            metadata={"appointment_id": appointment.id},
            appointment_id=appointment.id,
            reminder_stage="5m_before",
            idempotency_prefix=f"apt:{appointment.id}:v{reschedule_version}:5m_before:doctor",
            channels=("in_app",),
        )


async def _handle_rx_followup(db: AsyncSession, job: AutomationJob) -> None:
    res = await db.execute(
        select(Prescription)
        .options(
            selectinload(Prescription.patient),
            selectinload(Prescription.doctor).selectinload(Doctor.user),
        )
        .filter(Prescription.id == job.entity_id)
    )
    rx = res.scalars().first()
    if not rx or not rx.patient:
        return

    doctor_name = rx.doctor.user.full_name if rx.doctor and rx.doctor.user else "your doctor"
    await create_and_dispatch_notification(
        db=db,
        user_id=rx.patient.user_id,
        notification_type="prescription.followup",
        title="Follow-up visit reminder",
        body=(
            f"{doctor_name} recommended a follow-up check for '{rx.diagnosis}' "
            f"around {rx.follow_up_date}."
        ),
        action_url="/patient/find-doctors",
        metadata={"prescription_id": rx.id},
    )


async def process_due_jobs(db: AsyncSession, now: Optional[datetime] = None) -> int:
    current_time = now or datetime.utcnow()
    res = await db.execute(
        select(AutomationJob)
        .filter(
            AutomationJob.status == AutomationJobStatus.SCHEDULED,
            AutomationJob.run_at <= current_time,
        )
        .order_by(AutomationJob.run_at.asc())
        .limit(50)
    )
    jobs = res.scalars().all()
    processed = 0

    for job in jobs:
        job.status = AutomationJobStatus.RUNNING
        job.attempts += 1
        try:
            if job.job_type == "slot_expiry":
                await _handle_slot_expiry(db, job)
            elif job.job_type in ("apt_reminder_24h", "apt_reminder_1h", "apt_reminder_5m"):
                await _handle_appointment_reminder(db, job)
            elif job.job_type == "rx_followup":
                await _handle_rx_followup(db, job)

            job.status = AutomationJobStatus.COMPLETED
            job.completed_at = datetime.utcnow()
            processed += 1
        except Exception as exc:
            logger.exception("Automation job %s (%s) failed: %s", job.id, job.job_type, exc)
            job.last_error = str(exc)
            job.status = (
                AutomationJobStatus.FAILED
                if job.attempts >= 3
                else AutomationJobStatus.SCHEDULED
            )

    retried = await process_notification_retries(db, now=current_time)

    if jobs or retried:
        await db.commit()
    return processed


async def automation_scheduler_loop(stop_event: asyncio.Event) -> None:
    poll_seconds = max(5, settings.SCHEDULER_POLL_SECONDS)
    while not stop_event.is_set():
        try:
            async with AsyncSessionLocal() as db:
                await process_due_jobs(db)
        except Exception as exc:
            logger.warning("Scheduler tick error: %s", exc)

        try:
            await asyncio.wait_for(stop_event.wait(), timeout=poll_seconds)
        except asyncio.TimeoutError:
            continue
