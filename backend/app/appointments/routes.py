import uuid
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List, Optional
from app.config import settings
from app.database.session import get_db
from app.models.all_models import (
    User, Patient, Doctor, Appointment, Consultation, MedicalRecord, PatientInsuranceCard,
    UserRole, AppointmentStatus, ConsultationMode
)
from app.schemas.all_schemas import (
    AppointmentRescheduleRequest,
    AppointmentResponse,
    InsuranceCardResponse,
    MedicalRecordResponse,
    SlotLockRequest,
)
from app.patients.routes import serialize_insurance_card
from app.auth.security import get_current_user, ensure_appointment_participant, require_role
from app.automation.service import (
    cancel_jobs_for_entity,
    schedule_appointment_reminders,
    schedule_job,
)
from app.notifications.service import (
    cancel_pending_retries_for_appointment,
    dispatch_appointment_notifications,
)

router = APIRouter()

@router.post("/lock-slot", response_model=AppointmentResponse)
async def lock_appointment_slot(
    slot_req: SlotLockRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Retrieve patient record
    result = await db.execute(select(Patient).filter(Patient.user_id == current_user.id))
    patient = result.scalars().first()
    if not patient:
        # Create on demand
        patient = Patient(user_id=current_user.id)
        db.add(patient)
        await db.flush()

    # Check for duplicate non-cancelled booking in this slot
    conflict = await db.execute(
        select(Appointment).filter(
            Appointment.doctor_id == slot_req.doctor_id,
            Appointment.appointment_date == slot_req.appointment_date,
            Appointment.start_time == slot_req.start_time,
            Appointment.status.notin_([AppointmentStatus.CANCELLED])
        )
    )
    if conflict.scalars().first():
        raise HTTPException(status_code=409, detail="Selected slot is already reserved or held.")

    # Create appointment in PENDING_PAYMENT status
    appointment = Appointment(
        patient_id=patient.id,
        doctor_id=slot_req.doctor_id,
        appointment_date=slot_req.appointment_date,
        start_time=slot_req.start_time,
        end_time=slot_req.end_time,
        status=AppointmentStatus.PENDING_PAYMENT,
        consultation_mode=slot_req.consultation_mode,
        patient_notes=slot_req.patient_notes,
        ai_intake_summary=slot_req.ai_intake_summary
    )
    db.add(appointment)
    await db.flush()

    # Also pre-generate consultation room
    room_id = f"room-{uuid.uuid4().hex[:12]}"
    consultation = Consultation(
        appointment_id=appointment.id,
        room_id=room_id,
        patient_consent_given=True
    )
    db.add(consultation)

    await schedule_job(
        db=db,
        job_type="slot_expiry",
        entity_type="Appointment",
        entity_id=appointment.id,
        run_at=datetime.utcnow() + timedelta(minutes=settings.SLOT_LOCK_TTL_MINUTES),
        idempotency_key=f"slot_expiry:{appointment.id}",
    )

    await db.commit()

    # Eager load relationships for response
    refreshed = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.doctor).selectinload(Doctor.user),
            selectinload(Appointment.doctor).selectinload(Doctor.speciality),
            selectinload(Appointment.patient).selectinload(Patient.user)
        )
        .filter(Appointment.id == appointment.id)
    )
    return refreshed.scalars().first()


@router.post("/book", response_model=AppointmentResponse, status_code=201)
async def book_appointment_directly(
    book_req: SlotLockRequest,
    current_user: User = Depends(require_role(UserRole.PATIENT)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Patient).filter(Patient.user_id == current_user.id))
    patient = result.scalars().first()
    if not patient:
        patient = Patient(user_id=current_user.id)
        db.add(patient)
        await db.flush()

    doc_res = await db.execute(select(Doctor).filter(Doctor.id == book_req.doctor_id))
    if not doc_res.scalars().first():
        raise HTTPException(status_code=404, detail="Doctor not found")

    conflict = await db.execute(
        select(Appointment).filter(
            Appointment.doctor_id == book_req.doctor_id,
            Appointment.appointment_date == book_req.appointment_date,
            Appointment.start_time == book_req.start_time,
            Appointment.status.notin_([AppointmentStatus.CANCELLED]),
        )
    )
    if conflict.scalars().first():
        raise HTTPException(status_code=409, detail="Selected slot is already reserved or booked.")

    appointment = Appointment(
        patient_id=patient.id,
        doctor_id=book_req.doctor_id,
        appointment_date=book_req.appointment_date,
        start_time=book_req.start_time,
        end_time=book_req.end_time,
        status=AppointmentStatus.CONFIRMED,
        consultation_mode=book_req.consultation_mode,
        patient_notes=book_req.patient_notes,
        ai_intake_summary=book_req.ai_intake_summary,
    )
    db.add(appointment)
    await db.flush()

    consultation = Consultation(
        appointment_id=appointment.id,
        room_id=f"room-{uuid.uuid4().hex[:12]}",
        patient_consent_given=True,
    )
    db.add(consultation)
    await db.flush()

    loaded_res = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.doctor).selectinload(Doctor.user),
            selectinload(Appointment.doctor).selectinload(Doctor.speciality),
            selectinload(Appointment.patient).selectinload(Patient.user),
        )
        .filter(Appointment.id == appointment.id)
    )
    loaded_apt = loaded_res.scalars().first()

    await schedule_appointment_reminders(db, loaded_apt)
    await dispatch_appointment_notifications(
        db=db,
        appointment=loaded_apt,
        stage="booking_confirmation",
        reschedule_version=0,
        channels=("in_app", "email", "sms"),
    )
    await db.commit()
    await db.refresh(loaded_apt)
    return loaded_apt

@router.get("/my-appointments", response_model=List[AppointmentResponse])
async def get_my_appointments(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(Appointment)
        .options(
            selectinload(Appointment.doctor).selectinload(Doctor.user),
            selectinload(Appointment.doctor).selectinload(Doctor.speciality),
            selectinload(Appointment.patient).selectinload(Patient.user)
        )
        .order_by(Appointment.appointment_date.desc(), Appointment.start_time.desc())
    )

    if current_user.role == UserRole.PATIENT:
        pat_res = await db.execute(select(Patient).filter(Patient.user_id == current_user.id))
        patient = pat_res.scalars().first()
        if not patient:
            return []
        stmt = stmt.filter(Appointment.patient_id == patient.id)

    elif current_user.role == UserRole.DOCTOR:
        doc_res = await db.execute(select(Doctor).filter(Doctor.user_id == current_user.id))
        doctor = doc_res.scalars().first()
        if not doctor:
            return []
        stmt = stmt.filter(Appointment.doctor_id == doctor.id)

    result = await db.execute(stmt)
    return result.scalars().all()

@router.get("/{appointment_id}", response_model=AppointmentResponse)
async def get_appointment_details(
    appointment_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.doctor).selectinload(Doctor.user),
            selectinload(Appointment.doctor).selectinload(Doctor.speciality),
            selectinload(Appointment.patient).selectinload(Patient.user)
        )
        .filter(Appointment.id == appointment_id)
    )
    appointment = result.scalars().first()
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    ensure_appointment_participant(appointment, current_user)
    return appointment


@router.get("/{appointment_id}/reports", response_model=List[MedicalRecordResponse])
async def get_appointment_patient_medical_reports(
    appointment_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.doctor),
            selectinload(Appointment.patient),
        )
        .filter(Appointment.id == appointment_id)
    )
    appointment = result.scalars().first()
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")

    ensure_appointment_participant(appointment, current_user)
    if current_user.role == UserRole.DOCTOR and appointment.status == AppointmentStatus.CANCELLED:
        raise HTTPException(status_code=403, detail="Cannot view medical reports for a cancelled appointment")

    records_res = await db.execute(
        select(MedicalRecord)
        .filter(MedicalRecord.patient_id == appointment.patient_id)
        .order_by(MedicalRecord.report_date.desc(), MedicalRecord.created_at.desc())
    )
    return records_res.scalars().all()


@router.get("/{appointment_id}/cmchis-card", response_model=Optional[InsuranceCardResponse])
async def get_appointment_patient_cmchis_card(
    appointment_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.doctor),
            selectinload(Appointment.patient),
        )
        .filter(Appointment.id == appointment_id)
    )
    appointment = result.scalars().first()
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")

    ensure_appointment_participant(appointment, current_user)
    if current_user.role == UserRole.DOCTOR and appointment.status == AppointmentStatus.CANCELLED:
        raise HTTPException(status_code=403, detail="Cannot view insurance card for a cancelled appointment")

    card_res = await db.execute(
        select(PatientInsuranceCard)
        .options(selectinload(PatientInsuranceCard.patient).selectinload(Patient.user))
        .filter(PatientInsuranceCard.patient_id == appointment.patient_id)
    )
    card = card_res.scalars().first()
    return serialize_insurance_card(card) if card else None

@router.patch("/{appointment_id}/reschedule", response_model=AppointmentResponse)
async def reschedule_appointment(
    appointment_id: str,
    reschedule_in: AppointmentRescheduleRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.patient).selectinload(Patient.user),
            selectinload(Appointment.doctor).selectinload(Doctor.user),
            selectinload(Appointment.doctor).selectinload(Doctor.speciality),
        )
        .filter(Appointment.id == appointment_id)
    )
    appointment = result.scalars().first()
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")

    ensure_appointment_participant(appointment, current_user)
    if appointment.status in (
        AppointmentStatus.CANCELLED,
        AppointmentStatus.COMPLETED,
        AppointmentStatus.IN_PROGRESS,
    ):
        raise HTTPException(status_code=409, detail="This appointment can no longer be rescheduled")

    conflict = await db.execute(
        select(Appointment).filter(
            Appointment.id != appointment.id,
            Appointment.doctor_id == appointment.doctor_id,
            Appointment.appointment_date == reschedule_in.appointment_date,
            Appointment.start_time == reschedule_in.start_time,
            Appointment.status.notin_([AppointmentStatus.CANCELLED]),
        )
    )
    if conflict.scalars().first():
        raise HTTPException(status_code=409, detail="Target slot is already reserved or booked.")

    await cancel_jobs_for_entity(
        db,
        "Appointment",
        appointment.id,
        job_types=["apt_reminder_24h", "apt_reminder_1h", "apt_reminder_5m"],
    )
    await cancel_pending_retries_for_appointment(db, appointment.id)

    old_schedule = (appointment.appointment_date, appointment.start_time)
    appointment.appointment_date = reschedule_in.appointment_date
    appointment.start_time = reschedule_in.start_time
    appointment.end_time = reschedule_in.end_time
    if reschedule_in.consultation_mode is not None:
        appointment.consultation_mode = reschedule_in.consultation_mode
    appointment.status = AppointmentStatus.CONFIRMED
    appointment.reschedule_count = (getattr(appointment, "reschedule_count", 0) or 0) + 1

    await schedule_appointment_reminders(db, appointment)
    await dispatch_appointment_notifications(
        db=db,
        appointment=appointment,
        stage="rescheduled",
        old_schedule=old_schedule,
        reschedule_version=appointment.reschedule_count,
        channels=("in_app", "email", "sms"),
    )

    await db.commit()
    await db.refresh(appointment)
    return appointment


@router.patch("/{appointment_id}/complete", response_model=AppointmentResponse)
async def complete_appointment(
    appointment_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role not in (UserRole.DOCTOR, UserRole.ADMIN):
        raise HTTPException(status_code=403, detail="Only the assigned doctor or admin can mark completion")

    result = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.patient).selectinload(Patient.user),
            selectinload(Appointment.doctor).selectinload(Doctor.user),
            selectinload(Appointment.doctor).selectinload(Doctor.speciality),
        )
        .filter(Appointment.id == appointment_id)
    )
    appointment = result.scalars().first()
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    ensure_appointment_participant(appointment, current_user)

    if appointment.status == AppointmentStatus.CANCELLED:
        raise HTTPException(status_code=409, detail="Cancelled appointment cannot be completed")

    appointment.status = AppointmentStatus.COMPLETED
    await cancel_jobs_for_entity(db, "Appointment", appointment.id)
    await cancel_pending_retries_for_appointment(db, appointment.id)
    await db.commit()
    await db.refresh(appointment)
    return appointment


@router.patch("/{appointment_id}/cancel")
async def cancel_appointment(
    appointment_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.patient).selectinload(Patient.user),
            selectinload(Appointment.doctor).selectinload(Doctor.user),
        )
        .filter(Appointment.id == appointment_id)
    )
    appointment = result.scalars().first()
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")

    if current_user.role == UserRole.PATIENT:
        is_participant = appointment.patient.user_id == current_user.id
    elif current_user.role == UserRole.DOCTOR:
        is_participant = appointment.doctor.user_id == current_user.id
    else:
        is_participant = current_user.role == UserRole.ADMIN

    if not is_participant:
        raise HTTPException(status_code=403, detail="You are not allowed to cancel this appointment")

    if appointment.status not in (
        AppointmentStatus.PENDING_PAYMENT,
        AppointmentStatus.CONFIRMED,
        AppointmentStatus.RESCHEDULED,
    ):
        raise HTTPException(status_code=409, detail="This appointment can no longer be cancelled")

    appointment.status = AppointmentStatus.CANCELLED
    await cancel_jobs_for_entity(db, "Appointment", appointment.id)
    await cancel_pending_retries_for_appointment(db, appointment.id)

    await dispatch_appointment_notifications(
        db=db,
        appointment=appointment,
        stage="cancelled",
        reschedule_version=getattr(appointment, "reschedule_count", 0),
        channels=("in_app", "email", "sms"),
    )

    await db.commit()
    return {"message": "Appointment successfully cancelled"}
