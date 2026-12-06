import logging
from datetime import date, datetime, timedelta
from typing import Any, Dict, List, Optional

import httpx
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.config import settings
from app.models.all_models import (
    AIConversation,
    AIMessage,
    Appointment,
    AppointmentStatus,
    Doctor,
    DoctorAvailability,
    DoctorVerificationStatus,
    MedicalRecord,
    Patient,
    Prescription,
    Speciality,
    User,
    UserRole,
)
from app.schemas.all_schemas import AIChatRequest, AIChatResponse

logger = logging.getLogger("telemed.ai_agent")

CHAT_DISCLAIMER = (
    "This AI assistant shares general health navigation and triage guidance only. "
    "It is not a medical diagnosis—please consult a verified clinician."
)

RED_FLAG_KEYWORDS = [
    "chest pain",
    "heart attack",
    "unconscious",
    "stroke",
    "paralysis",
    "severe bleeding",
    "difficulty breathing",
    "shortness of breath",
    "coughing blood",
    "suicidal",
    "seizure",
    "collapsed",
]

SPECIALTY_NAMES = {
    "GENMED": "General Medicine",
    "DERMA": "Dermatology",
    "CARDIO": "Cardiology",
    "PEDIA": "Pediatrics",
    "ORTHO": "Orthopedics",
    "PSYCH": "Psychiatry & Therapy",
}

SPECIALTY_MAPPING = {
    "chest": "CARDIO",
    "heart": "CARDIO",
    "palpitation": "CARDIO",
    "bp": "CARDIO",
    "blood pressure": "CARDIO",
    "skin": "DERMA",
    "rash": "DERMA",
    "itching": "DERMA",
    "acne": "DERMA",
    "eczema": "DERMA",
    "hair": "DERMA",
    "fever": "GENMED",
    "cold": "GENMED",
    "cough": "GENMED",
    "headache": "GENMED",
    "migraine": "GENMED",
    "throat": "GENMED",
    "stomach": "GENMED",
    "nausea": "GENMED",
    "vomiting": "GENMED",
    "digestion": "GENMED",
    "child": "PEDIA",
    "infant": "PEDIA",
    "baby": "PEDIA",
    "kid": "PEDIA",
    "bone": "ORTHO",
    "joint": "ORTHO",
    "knee": "ORTHO",
    "fracture": "ORTHO",
    "back pain": "ORTHO",
    "anxiety": "PSYCH",
    "stress": "PSYCH",
    "depression": "PSYCH",
    "insomnia": "PSYCH",
    "sleep": "PSYCH",
}

GREETING_KEYWORDS = (
    "hi",
    "hello",
    "hey",
    "good morning",
    "good afternoon",
    "good evening",
    "namaste",
    "vanakkam",
)


def detect_red_flags(text: str) -> List[str]:
    normalized = text.lower()
    return [flag for flag in RED_FLAG_KEYWORDS if flag in normalized]


def build_emergency_warning(detected_red_flags: List[str]) -> str:
    return (
        "EMERGENCY ADVICE: Critical red flag symptoms detected ("
        + ", ".join(detected_red_flags)
        + "). Please immediately visit the nearest emergency room or dial emergency services (112/108). Telemedicine is not safe for acute medical emergencies."
    )


def recommend_speciality(text: str, default: Optional[str] = "GENMED") -> Optional[str]:
    normalized = text.lower()
    for keyword, spec_code in SPECIALTY_MAPPING.items():
        if keyword in normalized:
            return spec_code
    return default


async def tool_search_verified_doctors(
    db: AsyncSession,
    speciality_code: Optional[str] = None,
    limit: int = 3,
) -> List[Dict[str, Any]]:
    stmt = (
        select(Doctor)
        .options(selectinload(Doctor.user), selectinload(Doctor.speciality))
        .filter(Doctor.verification_status == DoctorVerificationStatus.VERIFIED)
    )
    if speciality_code:
        stmt = stmt.join(Doctor.speciality).filter(Speciality.code == speciality_code)

    res = await db.execute(stmt.limit(limit))
    doctors = res.scalars().all()
    if not doctors and speciality_code:
        # Fallback to any verified doctor if requested speciality has none seeded
        fallback_res = await db.execute(
            select(Doctor)
            .options(selectinload(Doctor.user), selectinload(Doctor.speciality))
            .filter(Doctor.verification_status == DoctorVerificationStatus.VERIFIED)
            .limit(limit)
        )
        doctors = fallback_res.scalars().all()

    return [
        {
            "id": d.id,
            "name": d.user.full_name if d.user else "Verified Doctor",
            "speciality": d.speciality.name if d.speciality else "General Medicine",
            "speciality_code": d.speciality.code if d.speciality else "GENMED",
            "fee": d.consultation_fee,
            "rating": d.rating,
            "languages": d.languages_spoken,
            "years_of_experience": d.years_of_experience,
        }
        for d in doctors
    ]


async def tool_get_next_available_slot(
    db: AsyncSession,
    doctor_id: str,
    target_date: Optional[str] = None,
) -> Optional[Dict[str, str]]:
    date_str = target_date or date.today().isoformat()
    try:
        date_obj = datetime.strptime(date_str, "%Y-%m-%d").date()
    except ValueError:
        date_obj = date.today()
        date_str = date_obj.isoformat()

    day_of_week = date_obj.weekday()
    avail_res = await db.execute(
        select(DoctorAvailability).filter(
            DoctorAvailability.doctor_id == doctor_id,
            DoctorAvailability.day_of_week == day_of_week,
            DoctorAvailability.is_active == True,
        )
    )
    availabilities = avail_res.scalars().all()

    booked_res = await db.execute(
        select(Appointment).filter(
            Appointment.doctor_id == doctor_id,
            Appointment.appointment_date == date_str,
            Appointment.status != AppointmentStatus.CANCELLED,
        )
    )
    booked = {(b.start_time, b.end_time) for b in booked_res.scalars().all()}

    ranges = availabilities or [
        DoctorAvailability(
            doctor_id=doctor_id,
            day_of_week=day_of_week,
            start_time="09:00",
            end_time="17:00",
            slot_duration_minutes=30,
        )
    ]

    for avail in ranges:
        curr = datetime.strptime(avail.start_time, "%H:%M")
        end_dt = datetime.strptime(avail.end_time, "%H:%M")
        step = timedelta(minutes=avail.slot_duration_minutes)
        while curr + step <= end_dt:
            s_str = curr.strftime("%H:%M")
            e_str = (curr + step).strftime("%H:%M")
            if (s_str, e_str) not in booked:
                return {"date": date_str, "start_time": s_str, "end_time": e_str}
            curr += step
    return None


async def tool_get_user_appointments(
    db: AsyncSession,
    current_user: User,
) -> List[Dict[str, Any]]:
    stmt = (
        select(Appointment)
        .options(
            selectinload(Appointment.doctor).selectinload(Doctor.user),
            selectinload(Appointment.doctor).selectinload(Doctor.speciality),
        )
        .order_by(Appointment.appointment_date.desc(), Appointment.start_time.desc())
        .limit(5)
    )
    if current_user.role == UserRole.PATIENT:
        pat = (await db.execute(select(Patient).filter(Patient.user_id == current_user.id))).scalars().first()
        if not pat:
            return []
        stmt = stmt.filter(Appointment.patient_id == pat.id)
    elif current_user.role == UserRole.DOCTOR:
        doc = (await db.execute(select(Doctor).filter(Doctor.user_id == current_user.id))).scalars().first()
        if not doc:
            return []
        stmt = stmt.filter(Appointment.doctor_id == doc.id)

    apts = (await db.execute(stmt)).scalars().all()
    return [
        {
            "id": a.id,
            "doctor_name": a.doctor.user.full_name if a.doctor and a.doctor.user else "Doctor",
            "speciality": a.doctor.speciality.name if a.doctor and a.doctor.speciality else "Consultation",
            "date": a.appointment_date,
            "start_time": a.start_time,
            "status": a.status.value,
        }
        for a in apts
    ]


async def tool_get_user_prescriptions(
    db: AsyncSession,
    current_user: User,
) -> List[Dict[str, Any]]:
    pat = (await db.execute(select(Patient).filter(Patient.user_id == current_user.id))).scalars().first()
    if not pat:
        return []
    res = await db.execute(
        select(Prescription)
        .options(selectinload(Prescription.doctor).selectinload(Doctor.user))
        .filter(Prescription.patient_id == pat.id)
        .order_by(Prescription.created_at.desc())
        .limit(5)
    )
    return [
        {
            "id": rx.id,
            "diagnosis": rx.diagnosis,
            "doctor_name": rx.doctor.user.full_name if rx.doctor and rx.doctor.user else "Doctor",
            "follow_up_date": rx.follow_up_date,
            "pdf_url": rx.pdf_url,
        }
        for rx in res.scalars().all()
    ]


async def tool_get_user_records(
    db: AsyncSession,
    current_user: User,
) -> List[Dict[str, Any]]:
    pat = (await db.execute(select(Patient).filter(Patient.user_id == current_user.id))).scalars().first()
    if not pat:
        return []
    res = await db.execute(
        select(MedicalRecord)
        .filter(MedicalRecord.patient_id == pat.id)
        .order_by(MedicalRecord.created_at.desc())
        .limit(8)
    )
    return [
        {
            "id": r.id,
            "title": r.title,
            "record_type": r.record_type,
            "hospital_name": r.hospital_name,
            "doctor_name": r.doctor_name,
            "report_date": r.report_date,
            "notes": r.notes,
        }
        for r in res.scalars().all()
    ]


async def build_doctor_previsit_summary(
    db: AsyncSession,
    appointment_id: str,
) -> Dict[str, Any]:
    res = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.patient).selectinload(Patient.user),
            selectinload(Appointment.doctor),
        )
        .filter(Appointment.id == appointment_id)
    )
    apt = res.scalars().first()
    if not apt:
        return {}

    patient = apt.patient
    recent_rxs = []
    uploaded_records = []
    if patient:
        rx_res = await db.execute(
            select(Prescription)
            .filter(Prescription.patient_id == patient.id)
            .order_by(Prescription.created_at.desc())
            .limit(3)
        )
        recent_rxs = [rx.diagnosis for rx in rx_res.scalars().all()]

        rec_res = await db.execute(
            select(MedicalRecord)
            .filter(MedicalRecord.patient_id == patient.id)
            .order_by(MedicalRecord.created_at.desc())
            .limit(5)
        )
        uploaded_records = [
            {
                "title": r.title,
                "record_type": r.record_type,
                "hospital_name": r.hospital_name,
                "report_date": r.report_date,
                "notes": r.notes,
            }
            for r in rec_res.scalars().all()
        ]

    return {
        "appointment_id": apt.id,
        "patient_name": patient.user.full_name if patient and patient.user else "Patient",
        "allergies": patient.allergies if patient and patient.allergies else "None reported",
        "chronic_conditions": patient.chronic_conditions if patient and patient.chronic_conditions else "None reported",
        "ai_intake_summary": apt.ai_intake_summary or apt.patient_notes or "No pre-visit brief submitted.",
        "recent_diagnoses": recent_rxs,
        "previous_hospital_records": uploaded_records,
        "advisory_note": "Assistive synthesis only—clinician retains full diagnostic and prescribing authority.",
    }


async def _optional_llm_refine(
    user_message: str,
    preferred_language: str,
    fallback_reply: str,
    tool_context: List[Dict[str, Any]],
    history: Optional[List[Dict[str, str]]] = None,
) -> str:
    api_key = settings.resolved_ai_api_key
    if not api_key:
        return fallback_reply
    history_text = ""
    if history:
        history_text = "\n".join(
            f"{m.get('role', 'user').upper()}: {m.get('content', '')}"
            for m in history[-6:]
        )

    system_prompt = (
        "You are TeleMedCare's AI Health Assistant. Answer ALL patient questions clearly, empathetically, and thoroughly "
        "(including symptoms, general health, medications, lab report understanding, diet/lifestyle, preventive care, and portal guidance). "
        "Never fabricate platform doctors, appointment slots, or prescriptions; when citing platform data, rely only on TOOL_CONTEXT. "
        "Include a brief reminder when giving health guidance that this does not replace an in-person or video doctor consultation. "
        f"Respond in {preferred_language}."
    )
    history_section = ""
    if history_text:
        history_section = f"RECENT_HISTORY:\n{history_text}\n"

    user_prompt = (
        f"TOOL_CONTEXT: {tool_context}\n"
        f"{history_section}"
        f"PATIENT_QUESTION: {user_message}"
    )

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            if api_key.startswith("sk-"):
                openai_model = settings.AI_MODEL if settings.AI_MODEL.startswith("gpt-") else "gpt-4o-mini"
                resp = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}"},
                    json={
                        "model": openai_model,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                        "temperature": 0.4,
                    },
                )
                resp.raise_for_status()
                data = resp.json()
                text = (
                    data.get("choices", [{}])[0]
                    .get("message", {})
                    .get("content", "")
                    .strip()
                )
                return text or fallback_reply

            url = f"{settings.AI_PROVIDER_URL}/{settings.AI_MODEL}:generateContent"
            resp = await client.post(
                url,
                params={"key": api_key},
                json={
                    "contents": [
                        {"parts": [{"text": f"{system_prompt}\n\n{user_prompt}"}]}
                    ]
                },
            )
            resp.raise_for_status()
            data = resp.json()
            text = (
                data.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "")
                .strip()
            )
            return text or fallback_reply
    except Exception as exc:
        logger.warning("LLM provider fallback triggered: %s", exc)
        return fallback_reply


async def _get_or_create_conversation(
    db: AsyncSession,
    current_user: User,
    conversation_id: Optional[str],
    initial_title: str,
) -> AIConversation:
    if conversation_id:
        res = await db.execute(
            select(AIConversation).filter(
                AIConversation.id == conversation_id,
                AIConversation.user_id == current_user.id,
            )
        )
        conv = res.scalars().first()
        if conv:
            return conv

    conv = AIConversation(
        user_id=current_user.id,
        role_context=current_user.role.value,
        title=initial_title[:120] or "AI Health Assistant",
    )
    db.add(conv)
    await db.flush()
    return conv


async def run_ai_agent_chat(
    payload: AIChatRequest,
    current_user: Optional[User] = None,
    db: Optional[AsyncSession] = None,
) -> AIChatResponse:
    message = payload.message.strip()
    lower = message.lower()
    tool_results: List[Dict[str, Any]] = []
    recommended_doctors: List[Dict[str, Any]] = []
    booking_proposal: Optional[Dict[str, Any]] = None
    recommended_code: Optional[str] = None
    recommended_name: Optional[str] = None
    suggested_actions: List[str] = []
    has_red_flags = False
    emergency_warning: Optional[str] = None
    if payload.patient_context:
        tool_results.append({"tool": "patient_context", "profile": payload.patient_context})

    # 1. Deterministic pre-LLM emergency gate
    detected_red_flags = detect_red_flags(lower)
    if detected_red_flags:
        has_red_flags = True
        emergency_warning = build_emergency_warning(detected_red_flags)
        recommended_code = "CARDIO" if ("chest" in lower or "heart" in lower) else None
        recommended_name = "Emergency Care (112 / 108)"
        reply = (
            f"I noticed urgent symptoms ({', '.join(detected_red_flags)}). "
            "Please do not wait for an online consultation—call 112/108 or go to the nearest emergency department immediately."
        )
        tool_results.append({"tool": "triage_red_flags", "flags": detected_red_flags})
    elif any(word in lower for word in ("book", "appointment", "slot", "schedule", "consult")):
        if db and current_user and current_user.role == UserRole.PATIENT:
            apts = await tool_get_user_appointments(db, current_user)
            tool_results.append({"tool": "get_my_appointments", "count": len(apts), "items": apts})

        if db:
            # Check if symptoms in history point to a specialty
            hist_text = " ".join(m.content for m in payload.history[-4:] if m.role == "user")
            spec_code = recommend_speciality(f"{lower} {hist_text}", default=None)
            recommended_doctors = await tool_search_verified_doctors(db, speciality_code=spec_code, limit=2)
            tool_results.append({"tool": "search_verified_doctors", "doctors": recommended_doctors})
            if recommended_doctors:
                top_doc = recommended_doctors[0]
                slot = await tool_get_next_available_slot(db, top_doc["id"])
                if slot:
                    booking_proposal = {
                        "doctor_id": top_doc["id"],
                        "doctor_name": top_doc["name"],
                        "speciality": top_doc["speciality"],
                        "date": slot["date"],
                        "start_time": slot["start_time"],
                        "end_time": slot["end_time"],
                        "fee": top_doc["fee"],
                        "requires_confirmation": True,
                    }
                    tool_results.append({"tool": "propose_booking", "proposal": booking_proposal})

        fallback_reply = (
            "I checked live verified specialists and open slots for you. "
            "You can confirm the proposed slot below or open Find Doctor to compare doctors and times."
            if booking_proposal
            else "You can book an online video visit in 3 quick steps: open Find Doctor, pick a verified specialist and preferred time slot, and confirm your booking."
        )
        history_dicts = [{"role": m.role, "content": m.content} for m in payload.history]
        reply = await _optional_llm_refine(
            message, payload.preferred_language or "English", fallback_reply, tool_results, history_dicts
        )
        suggested_actions = ["Find Doctor", "View Appointments"]
    elif any(word in lower for word in ("prescription", "medicine", "rx", "tablet", "refill")):
        if db and current_user and current_user.role == UserRole.PATIENT:
            rxs = await tool_get_user_prescriptions(db, current_user)
            tool_results.append({"tool": "get_my_prescriptions", "count": len(rxs), "items": rxs})
            if rxs:
                latest = rxs[0]
                fallback_reply = (
                    f"You have {len(rxs)} recent prescription(s) on file—most recently '{latest['diagnosis']}' "
                    f"from {latest['doctor_name']}. Open My Prescriptions to review details or download PDFs."
                )
            else:
                fallback_reply = "You don't have any recorded prescriptions yet. After a consultation, digital prescriptions appear in My Prescriptions."
        else:
            fallback_reply = (
                "Your active and past digital prescriptions from verified doctors are available under My Prescriptions, "
                "where you can also download PDF copies."
            )
        history_dicts = [{"role": m.role, "content": m.content} for m in payload.history]
        reply = await _optional_llm_refine(
            message, payload.preferred_language or "English", fallback_reply, tool_results, history_dicts
        )
        suggested_actions = ["My Prescriptions"]
    elif any(word in lower for word in ("record", "lab", "report", "test", "glucose", "cholesterol", "hospital", "discharge", "scan", "mri", "xray")):
        if db and current_user and current_user.role == UserRole.PATIENT:
            records = await tool_get_user_records(db, current_user)
            tool_results.append({"tool": "get_my_records", "count": len(records), "items": records})
            if records:
                latest = records[0]
                hosp = f" ({latest['hospital_name']})" if latest.get("hospital_name") else ""
                fallback_reply = (
                    f"You have {len(records)} uploaded medical record(s)—most recently '{latest['title']}'{hosp}. "
                    "You can view, preview, or add more hospital reports in My Profile or Health Records."
                )
            else:
                fallback_reply = (
                    "No previous hospital reports are uploaded yet. Open My Profile to upload discharge summaries, "
                    "lab reports, or scans from other hospitals so your doctor can review them in real time."
                )
        else:
            fallback_reply = "You can upload and review previous hospital reports and diagnostic lab summaries anytime in My Profile or Health Records."
        history_dicts = [{"role": m.role, "content": m.content} for m in payload.history]
        reply = await _optional_llm_refine(
            message, payload.preferred_language or "English", fallback_reply, tool_results, history_dicts
        )
        suggested_actions = ["Health Records"]
    elif any(word in lower for word in ("video", "call", "join")):
        reply = (
            "When you have a confirmed visit, click 'Join Video Call' from your Dashboard banner or Appointments tab "
            "about 5 minutes before your scheduled slot."
        )
        suggested_actions = ["View Appointments", "Find Doctor"]
    else:
        matched_code = recommend_speciality(lower, default=None)
        if not matched_code and payload.history:
            recent_user_text = " ".join(m.content for m in payload.history[-4:] if m.role == "user")
            matched_code = recommend_speciality(recent_user_text, default=None)

        history_dicts = [{"role": m.role, "content": m.content} for m in payload.history]
        if matched_code:
            recommended_code = matched_code
            recommended_name = SPECIALTY_NAMES.get(matched_code, "General Medicine")
            if db:
                recommended_doctors = await tool_search_verified_doctors(db, speciality_code=matched_code, limit=2)
                tool_results.append({"tool": "search_verified_doctors", "doctors": recommended_doctors})
                if recommended_doctors:
                    slot = await tool_get_next_available_slot(db, recommended_doctors[0]["id"])
                    if slot:
                        booking_proposal = {
                            "doctor_id": recommended_doctors[0]["id"],
                            "doctor_name": recommended_doctors[0]["name"],
                            "speciality": recommended_doctors[0]["speciality"],
                            "date": slot["date"],
                            "start_time": slot["start_time"],
                            "end_time": slot["end_time"],
                            "fee": recommended_doctors[0]["fee"],
                            "requires_confirmation": True,
                        }
                        tool_results.append({"tool": "propose_booking", "proposal": booking_proposal})

            fallback_reply = (
                f"Based on what you shared, consulting a **{recommended_name}** specialist is recommended. "
                "To help your doctor prepare, note how long the symptoms have lasted, their severity, and any known allergies. "
                "Meanwhile, stay hydrated, rest, and avoid starting new medication without medical advice."
            )
            reply = await _optional_llm_refine(
                message, payload.preferred_language or "English", fallback_reply, tool_results, history_dicts
            )
            suggested_actions = [f"Find {recommended_name} Doctor", "View Appointments"]
        elif any(lower == g or lower.startswith(f"{g} ") for g in GREETING_KEYWORDS) or lower in ("help", "hi!", "hello!"):
            fallback_reply = (
                "Hello! I'm your TeleMedCare AI Health Assistant. Ask me any health, symptom, medication, lab report, "
                "or appointment question, or pick a quick action below."
            )
            reply = await _optional_llm_refine(
                message, payload.preferred_language or "English", fallback_reply, tool_results, history_dicts
            )
            suggested_actions = ["Find Doctor", "View Appointments", "My Prescriptions"]
        else:
            recommended_code = "GENMED"
            recommended_name = "General Medicine"
            fallback_reply = (
                "I can help answer your health questions, match symptoms to a specialist, or guide you around your patient portal. "
                "Try describing what you're feeling or configure AI_API_KEY for full medical Q&A."
            )
            reply = await _optional_llm_refine(
                message, payload.preferred_language or "English", fallback_reply, tool_results, history_dicts
            )
            suggested_actions = ["Find General Medicine Doctor", "View Appointments", "Health Records"]

    conversation_id: Optional[str] = payload.conversation_id
    if db and current_user:
        conv = await _get_or_create_conversation(db, current_user, payload.conversation_id, message)
        conversation_id = conv.id
        db.add(
            AIMessage(
                conversation_id=conv.id,
                sender="user",
                content=message,
                has_red_flags=has_red_flags,
            )
        )
        db.add(
            AIMessage(
                conversation_id=conv.id,
                sender="assistant",
                content=reply,
                tool_calls_json=tool_results or None,
                has_red_flags=has_red_flags,
                recommended_speciality_code=recommended_code,
            )
        )
        conv.updated_at = datetime.utcnow()
        await db.commit()

    return AIChatResponse(
        conversation_id=conversation_id,
        reply=reply,
        has_red_flags=has_red_flags,
        emergency_warning=emergency_warning,
        recommended_speciality_code=recommended_code,
        recommended_speciality_name=recommended_name,
        recommended_doctors=recommended_doctors,
        booking_proposal=booking_proposal,
        tool_results=tool_results,
        suggested_actions=suggested_actions,
        disclaimer=CHAT_DISCLAIMER,
    )
