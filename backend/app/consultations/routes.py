from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from jose import JWTError, jwt
from redis.asyncio import Redis
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from datetime import datetime
import json
import logging
from app.database.session import get_db
from app.models.all_models import (
    User, Appointment, Consultation, Doctor, Patient,
    UserRole, AppointmentStatus
)
from app.schemas.all_schemas import ConsultationRoomResponse, ClinicalNoteUpdate
from app.auth.security import get_current_user
from app.automation.service import cancel_jobs_for_entity
from app.notifications.service import (
    cancel_pending_retries_for_appointment,
    create_and_dispatch_notification,
)
from app.config import settings

router = APIRouter()
logger = logging.getLogger(__name__)

# Free public STUN servers for WebRTC audio/video peer connection
DEFAULT_ICE_SERVERS = [
    {"urls": "stun:stun.l.google.com:19302"},
    {"urls": "stun:stun1.l.google.com:19302"},
    {"urls": "stun:stun2.l.google.com:19302"}
]


def configured_ice_servers():
    servers = list(DEFAULT_ICE_SERVERS)
    if settings.TURN_URLS and settings.TURN_USERNAME and settings.TURN_CREDENTIAL:
        urls = [url.strip() for url in settings.TURN_URLS.split(",") if url.strip()]
        if urls:
            servers.append({"urls": urls, "username": settings.TURN_USERNAME, "credential": settings.TURN_CREDENTIAL})
    return servers


def ensure_consultation_participant(appointment: Appointment, current_user: User) -> None:
    assigned_patient = current_user.role == UserRole.PATIENT and appointment.patient.user_id == current_user.id
    assigned_doctor = current_user.role == UserRole.DOCTOR and appointment.doctor.user_id == current_user.id
    if not (assigned_patient or assigned_doctor):
        raise HTTPException(status_code=403, detail="Only the assigned patient and doctor may access this consultation.")


@router.websocket("/signal/{appointment_id}")
async def consultation_signaling(websocket: WebSocket, appointment_id: str, token: str):
    """Relay appointment-scoped WebRTC negotiation through Redis pub/sub."""
    try:
        claims = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id = claims.get("sub")
        if not user_id:
            raise ValueError("Token has no subject")
    except (JWTError, ValueError):
        await websocket.close(code=4401, reason="Invalid authentication token")
        return

    if not settings.REDIS_URL:
        await websocket.close(code=1013, reason="Consultation signaling is unavailable")
        return

    from app.database.session import AsyncSessionLocal
    async with AsyncSessionLocal() as db:
        user_result = await db.execute(select(User).filter(User.id == user_id))
        user = user_result.scalars().first()
        apt_result = await db.execute(
            select(Appointment).options(
                selectinload(Appointment.consultation),
                selectinload(Appointment.patient),
                selectinload(Appointment.doctor),
            ).filter(Appointment.id == appointment_id)
        )
        appointment = apt_result.scalars().first()
        assigned = appointment and (
            (user and user.role == UserRole.PATIENT and appointment.patient.user_id == user.id)
            or (user and user.role == UserRole.DOCTOR and appointment.doctor.user_id == user.id)
        )
        if (not user or not user.is_active or not assigned or not appointment.consultation
                or appointment.consultation.ended_at
                or appointment.status not in (AppointmentStatus.CONFIRMED, AppointmentStatus.IN_PROGRESS)):
            await websocket.close(code=4403, reason="Not assigned to an active confirmed appointment")
            return
        role = user.role.value

    redis = Redis.from_url(settings.REDIS_URL, decode_responses=True)
    pubsub = redis.pubsub()
    channel = f"consultation:{appointment_id}:{appointment.consultation.room_id}"
    await pubsub.subscribe(channel)
    await websocket.accept()

    async def relay_to_socket():
        try:
            async for event in pubsub.listen():
                if event.get("type") == "message":
                    await websocket.send_text(event["data"])
        except (WebSocketDisconnect, RuntimeError):
            pass

    import asyncio
    relay_task = asyncio.create_task(relay_to_socket())
    try:
        await redis.publish(channel, json.dumps({"type": "participant-joined", "sender": user_id, "role": role}))
        async for message in websocket.iter_text():
            await redis.publish(channel, message)
    except WebSocketDisconnect:
        pass
    finally:
        try:
            await redis.publish(channel, json.dumps({"type": "participant-left", "sender": user_id, "role": role}))
        except Exception:
            pass
        relay_task.cancel()
        try:
            await relay_task
        except asyncio.CancelledError:
            pass
        await pubsub.unsubscribe(channel)
        await pubsub.aclose()
        await redis.aclose()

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
    ensure_consultation_participant(appointment, current_user)
    if (current_user.role not in (UserRole.PATIENT, UserRole.DOCTOR)
            or appointment.status not in (AppointmentStatus.CONFIRMED, AppointmentStatus.IN_PROGRESS)):
        raise HTTPException(status_code=403, detail="Only assigned participants can join a confirmed consultation.")

    consultation = appointment.consultation
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation session not generated")
    if consultation.ended_at:
        raise HTTPException(status_code=403, detail="This consultation has ended.")

    room_id = consultation.room_id
    consultation_id = consultation.id
    doctor_name = appointment.doctor.user.full_name
    patient_name = appointment.patient.user.full_name

    # Update started_at if first time joining
    if not consultation.started_at:
        consultation.started_at = datetime.utcnow()
        appointment.status = AppointmentStatus.IN_PROGRESS
        other_user_id = (
            appointment.doctor.user_id
            if current_user.role == UserRole.PATIENT
            else appointment.patient.user_id
        )
        await db.commit()
        try:
            await create_and_dispatch_notification(
                db=db,
                user_id=other_user_id,
                notification_type="consultation.started",
                title="Consultation room active",
                body=f"{current_user.full_name} has joined the video consultation room.",
                action_url=f"/consultation/{appointment_id}",
                metadata={"appointment_id": appointment_id, "consultation_id": consultation_id},
            )
            await db.commit()
        except Exception:
            await db.rollback()
            logger.exception("Could not create consultation-start notification for appointment %s", appointment_id)

    return ConsultationRoomResponse(
        consultation_id=consultation_id,
        appointment_id=appointment_id,
        room_id=room_id,
        ice_servers=configured_ice_servers(),
        doctor_name=doctor_name,
        patient_name=patient_name
    )

@router.post("/room/{consultation_id}/notes")
async def save_doctor_clinical_notes(
    consultation_id: str,
    note_in: ClinicalNoteUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Consultation)
        .options(
            selectinload(Consultation.appointment).selectinload(Appointment.patient),
            selectinload(Consultation.appointment).selectinload(Appointment.doctor),
        )
        .filter(Consultation.id == consultation_id)
    )
    consultation = result.scalars().first()
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation not found")
    ensure_consultation_participant(consultation.appointment, current_user)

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
        .options(
            selectinload(Consultation.appointment).selectinload(Appointment.patient),
            selectinload(Consultation.appointment).selectinload(Appointment.doctor),
        )
        .filter(Consultation.id == consultation_id)
    )
    consultation = result.scalars().first()
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation not found")
    ensure_consultation_participant(consultation.appointment, current_user)

    consultation.ended_at = datetime.utcnow()
    consultation.appointment.status = AppointmentStatus.COMPLETED
    await cancel_jobs_for_entity(db, "Appointment", consultation.appointment.id)
    await cancel_pending_retries_for_appointment(db, consultation.appointment.id)
    await db.commit()
    if settings.REDIS_URL:
        redis = Redis.from_url(settings.REDIS_URL, decode_responses=True)
        channel = f"consultation:{consultation.appointment.id}:{consultation.room_id}"
        await redis.publish(channel, json.dumps({"type": "consultation-ended", "sender": current_user.id}))
        await redis.aclose()
    return {"message": "Consultation ended and marked as completed"}
