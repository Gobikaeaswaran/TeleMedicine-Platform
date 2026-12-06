import pytest

from app.ai.routes import ai_health_chat
from app.schemas.all_schemas import AIChatMessage, AIChatRequest


@pytest.mark.asyncio
async def test_ai_chat_flags_emergency_red_flag_symptoms():
    response = await ai_health_chat(
        AIChatRequest(message="I have severe chest pain and difficulty breathing")
    )

    assert response.has_red_flags is True
    assert response.emergency_warning is not None
    assert "112/108" in response.reply


@pytest.mark.asyncio
async def test_ai_chat_recommends_dermatology_for_skin_rash():
    response = await ai_health_chat(
        AIChatRequest(message="I have a red skin rash with itching on my arm")
    )

    assert response.has_red_flags is False
    assert response.recommended_speciality_code == "DERMA"
    assert response.recommended_speciality_name == "Dermatology"
    assert "Find Dermatology Doctor" in response.suggested_actions


@pytest.mark.asyncio
async def test_ai_chat_uses_history_for_followup_context():
    response = await ai_health_chat(
        AIChatRequest(
            message="It started 3 days ago",
            history=[
                AIChatMessage(role="user", content="My knee joint hurts when walking"),
                AIChatMessage(role="assistant", content="Tell me more about your symptoms."),
            ],
        )
    )

    assert response.has_red_flags is False
    assert response.recommended_speciality_code == "ORTHO"
    assert response.recommended_speciality_name == "Orthopedics"


@pytest.mark.asyncio
async def test_ai_chat_handles_appointment_navigation_intent():
    response = await ai_health_chat(
        AIChatRequest(message="How do I book an appointment?")
    )

    assert response.has_red_flags is False
    assert "Find Doctor" in response.suggested_actions
    assert "View Appointments" in response.suggested_actions
