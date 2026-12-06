from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from datetime import datetime
from app.database.session import get_db
from app.models.all_models import (
    User, Appointment, Consultation, Doctor, Patient,
    UserRole, AppointmentStatus
)
from app.schemas.all_schemas import ConsultationRoomResponse, ClinicalNoteUpdate
from app.auth.security import get_current_user

router = APIRouter()

# Free public STUN servers for WebRTC audio/video peer connection
DEFAULT_ICE_SERVERS = [
    {"urls": "stun:stun.l.google.com:19302"},
    {"urls": "stun:stun1.l.google.com:19302"},
    {"urls": "stun:stun2.l.google.com:19302"}
]

@router.get("/room/{appointment_id}", response_model=ConsultationRoomResponse)
async def get_consultation_room(
    appointment_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.consultation),
            selectinload(Appointment.doctor).selectinload(Doctor.user),
            selectinload(Appointment.patient).selectinload(Patient.user)
        )
        .filter(Appointment.id == appointment_id)
    )
    appointment = result.scalars().first()
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")

    consultation = appointment.consultation
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation session not generated")

    # Update started_at if first time joining
    if not consultation.started_at:
        consultation.started_at = datetime.utcnow()
        appointment.status = AppointmentStatus.IN_PROGRESS
        await db.commit()

    return ConsultationRoomResponse(
        consultation_id=consultation.id,
        appointment_id=appointment.id,
        room_id=consultation.room_id,
        ice_servers=DEFAULT_ICE_SERVERS,
        doctor_name=appointment.doctor.user.full_name,
        patient_name=appointment.patient.user.full_name
    )

@router.post("/room/{consultation_id}/notes")
async def save_doctor_clinical_notes(
    consultation_id: str,
    note_in: ClinicalNoteUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Consultation).filter(Consultation.id == consultation_id)
    )
    consultation = result.scalars().first()
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation not found")

    consultation.doctor_clinical_notes = note_in.doctor_clinical_notes
    await db.commit()
    return {"message": "Clinical notes updated successfully"}

@router.post("/room/{consultation_id}/end")
async def end_consultation(
    consultation_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Consultation)
        .options(selectinload(Consultation.appointment))
        .filter(Consultation.id == consultation_id)
    )
    consultation = result.scalars().first()
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation not found")

    consultation.ended_at = datetime.utcnow()
    consultation.appointment.status = AppointmentStatus.COMPLETED
    await db.commit()
    return {"message": "Consultation ended and marked as completed"}
