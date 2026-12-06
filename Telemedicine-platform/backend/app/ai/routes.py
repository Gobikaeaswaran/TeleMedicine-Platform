import re
from fastapi import APIRouter
from app.schemas.all_schemas import AIIntakeRequest, AIIntakeResponse

router = APIRouter()

# Red flags requiring immediate in-person emergency intervention
RED_FLAG_KEYWORDS = [
    "chest pain", "heart attack", "unconscious", "stroke", "paralysis", 
    "severe bleeding", "difficulty breathing", "shortness of breath", 
    "coughing blood", "suicidal", "seizure", "collapsed"
]

SPECIALTY_MAPPING = {
    "chest": "CARDIO",
    "heart": "CARDIO",
    "bp": "CARDIO",
    "skin": "DERMA",
    "rash": "DERMA",
    "itching": "DERMA",
    "acne": "DERMA",
    "fever": "GENMED",
    "cold": "GENMED",
    "cough": "GENMED",
    "headache": "GENMED",
    "stomach": "GENMED",
    "digestion": "GENMED",
    "child": "PEDIA",
    "infant": "PEDIA",
    "baby": "PEDIA",
    "bone": "ORTHO",
    "joint": "ORTHO",
    "fracture": "ORTHO",
    "back pain": "ORTHO"
}

@router.post("/intake-summary", response_model=AIIntakeResponse)
async def process_ai_intake(intake: AIIntakeRequest):
    combined_text = f"{intake.chief_complaint} {intake.symptoms_description}".lower()

    # Red flag screening
    detected_red_flags = [flag for flag in RED_FLAG_KEYWORDS if flag in combined_text]
    has_red_flags = len(detected_red_flags) > 0

    emergency_warning = None
    if has_red_flags:
        emergency_warning = (
            "EMERGENCY ADVICE: Critical red flag symptoms detected ("
            + ", ".join(detected_red_flags)
            + "). Please immediately visit the nearest emergency room or dial emergency services (112/108). Telemedicine is not safe for acute medical emergencies."
        )

    # Determine recommended specialty
    recommended_specialty = "GENMED"
    for keyword, spec_code in SPECIALTY_MAPPING.items():
        if keyword in combined_text:
            recommended_specialty = spec_code
            break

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
        patient_friendly_summary=patient_friendly_summary
    )
