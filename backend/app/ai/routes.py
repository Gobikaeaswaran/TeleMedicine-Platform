from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Header
from jose import JWTError, jwt
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.ai.agent_service import (
    build_doctor_previsit_summary,
    build_emergency_warning,
    detect_red_flags,
    recommend_speciality,
    run_ai_agent_chat,
)
from app.auth.security import ensure_appointment_participant, get_current_user, require_role
from app.config import settings
from app.database.session import get_db
from app.models.all_models import AIConversation, Appointment, User, UserRole
from app.schemas.all_schemas import (
    AIChatRequest,
    AIChatResponse,
    AIConversationDetail,
    AIConversationSummary,
    AIIntakeRequest,
    AIIntakeResponse,
)

router = APIRouter()


async def get_optional_user(
    authorization: Optional[str] = Header(default=None),
    db: AsyncSession = Depends(get_db),
) -> Optional[User]:
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    token = authorization.split(" ", 1)[1].strip()
    if not token or token.startswith("demo_"):
        return None
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            return None
    except JWTError:
        return None

    res = await db.execute(select(User).filter(User.id == user_id, User.is_active == True))
    return res.scalars().first()


@router.post("/intake-summary", response_model=AIIntakeResponse)
async def process_ai_intake(intake: AIIntakeRequest):
    combined_text = f"{intake.chief_complaint} {intake.symptoms_description}".lower()

    detected_red_flags = detect_red_flags(combined_text)
    has_red_flags = len(detected_red_flags) > 0
    emergency_warning = build_emergency_warning(detected_red_flags) if has_red_flags else None
    recommended_specialty = recommend_speciality(combined_text, default="GENMED") or "GENMED"

    clinical_summary = (
        f"Chief Complaint: {intake.chief_complaint}\n"
        f"Duration: {intake.duration}\n"
        f"Symptoms: {intake.symptoms_description}\n"
        f"Existing Conditions: {intake.existing_conditions or 'None reported'}\n"
        f"Emergency Screening: {'RED FLAGS PRESENT (' + ', '.join(detected_red_flags) + ')' if has_red_flags else 'Clear'}\n"
        f"Language: {intake.preferred_language}"
    )

    patient_friendly_summary = (
        f"Your symptoms ({intake.chief_complaint} for {intake.duration}) have been pre-screened. "
        f"A clinical brief has been created for your consultation with the specialist."
    )

    return AIIntakeResponse(
        has_red_flags=has_red_flags,
        emergency_warning=emergency_warning,
        recommended_speciality_code=recommended_specialty,
        clinical_summary_for_doctor=clinical_summary,
        patient_friendly_summary=patient_friendly_summary,
    )


@router.post("/chat", response_model=AIChatResponse)
async def ai_health_chat(
    payload: AIChatRequest,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Optional[AsyncSession] = Depends(get_db),
):
    safe_user = current_user if isinstance(current_user, User) else None
    safe_db = db if isinstance(db, AsyncSession) else None
    return await run_ai_agent_chat(payload, current_user=safe_user, db=safe_db)


@router.get("/conversations", response_model=List[AIConversationSummary])
async def list_ai_conversations(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(AIConversation)
        .filter(AIConversation.user_id == current_user.id)
        .order_by(AIConversation.updated_at.desc())
        .limit(20)
    )
    return res.scalars().all()


@router.get("/conversations/{conversation_id}", response_model=AIConversationDetail)
async def get_ai_conversation_detail(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(AIConversation)
        .options(selectinload(AIConversation.messages))
        .filter(
            AIConversation.id == conversation_id,
            AIConversation.user_id == current_user.id,
        )
    )
    conv = res.scalars().first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conv


@router.post("/doctor/previsit-summary/{appointment_id}")
async def doctor_previsit_summary(
    appointment_id: str,
    current_user: User = Depends(require_role(UserRole.DOCTOR)),
    db: AsyncSession = Depends(get_db),
):
    apt_res = await db.execute(
        select(Appointment)
        .options(selectinload(Appointment.patient), selectinload(Appointment.doctor))
        .filter(Appointment.id == appointment_id)
    )
    apt = apt_res.scalars().first()
    if not apt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    ensure_appointment_participant(apt, current_user)
    return await build_doctor_previsit_summary(db, appointment_id)
