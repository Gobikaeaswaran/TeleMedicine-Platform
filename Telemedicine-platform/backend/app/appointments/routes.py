import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List
from app.database.session import get_db
from app.models.all_models import (
    User, Patient, Doctor, Appointment, Consultation,
    UserRole, AppointmentStatus, ConsultationMode
)
from app.schemas.all_schemas import SlotLockRequest, AppointmentResponse
from app.auth.security import get_current_user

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
            selectinload(Appointment.patient),
            selectinload(Appointment.doctor)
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

    if appointment.status not in (AppointmentStatus.PENDING_PAYMENT, AppointmentStatus.CONFIRMED):
        raise HTTPException(status_code=409, detail="This appointment can no longer be cancelled")

    appointment.status = AppointmentStatus.CANCELLED
    await db.commit()
    return {"message": "Appointment successfully cancelled"}
