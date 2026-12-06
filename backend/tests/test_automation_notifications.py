from datetime import datetime, timedelta
import pytest
from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.ai.agent_service import run_ai_agent_chat
from app.auth.security import ensure_appointment_participant
from app.automation.service import (
    cancel_jobs_for_entity,
    process_due_jobs,
    schedule_appointment_reminders,
    schedule_job,
)
from app.database.session import Base
from app.models.all_models import (
    AIConversation,
    AIMessage,
    Appointment,
    AppointmentStatus,
    AuditLog,
    AutomationJob,
    AutomationJobStatus,
    Doctor,
    DoctorVerificationStatus,
    MedicalRecord,
    Notification,
    NotificationPreference,
    NotificationStatus,
    Patient,
    Speciality,
    User,
    UserRole,
)
from app.notifications.service import create_and_dispatch_notification
from app.schemas.all_schemas import AIChatRequest
from sqlalchemy.future import select


@pytest.fixture
async def async_db():
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    Session = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)
    async with Session() as session:
        yield session
    await engine.dispose()


async def _seed_users_and_appointment(db: AsyncSession, status=AppointmentStatus.PENDING_PAYMENT):
    pat_user = User(
        email="pat@test.com",
        phone_number="+910000000001",
        hashed_password="hash",
        full_name="Test Patient",
        role=UserRole.PATIENT,
        is_verified=True,
    )
    doc_user = User(
        email="doc@test.com",
        phone_number="+910000000002",
        hashed_password="hash",
        full_name="Dr. Test Doctor",
        role=UserRole.DOCTOR,
        is_verified=True,
    )
    db.add_all([pat_user, doc_user])
    await db.flush()

    spec = Speciality(name="Dermatology", code="DERMA", description="Skin care")
    db.add(spec)
    await db.flush()

    patient = Patient(user_id=pat_user.id, allergies="Penicillin")
    doctor = Doctor(
        user_id=doc_user.id,
        speciality_id=spec.id,
        medical_license_number="LIC-1001",
        license_council="Test Council",
        qualifications="MBBS, MD",
        years_of_experience=8,
        consultation_fee=600.0,
        verification_status=DoctorVerificationStatus.VERIFIED,
    )
    db.add_all([patient, doctor])
    await db.flush()

    visit_dt = datetime.utcnow() + timedelta(hours=2)
    apt = Appointment(
        patient_id=patient.id,
        doctor_id=doctor.id,
        appointment_date=visit_dt.strftime("%Y-%m-%d"),
        start_time=visit_dt.strftime("%H:%M"),
        end_time=(visit_dt + timedelta(minutes=30)).strftime("%H:%M"),
        status=status,
    )
    db.add(apt)
    await db.commit()
    return pat_user, doc_user, patient, doctor, apt


@pytest.mark.asyncio
async def test_slot_expiry_job_cancels_pending_payment_and_notifies(async_db: AsyncSession):
    pat_user, _, _, _, apt = await _seed_users_and_appointment(
        async_db, status=AppointmentStatus.PENDING_PAYMENT
    )

    await schedule_job(
        db=async_db,
        job_type="slot_expiry",
        entity_type="Appointment",
        entity_id=apt.id,
        run_at=datetime.utcnow() - timedelta(minutes=1),
        idempotency_key=f"slot_expiry:{apt.id}",
    )
    await async_db.commit()

    processed = await process_due_jobs(async_db)
    assert processed == 1

    await async_db.refresh(apt)
    assert apt.status == AppointmentStatus.CANCELLED

    notif_res = await async_db.execute(
        select(Notification).filter(Notification.user_id == pat_user.id)
    )
    notifs = notif_res.scalars().all()
    assert len(notifs) >= 1
    assert any(n.notification_type == "appointment.slot_expired" for n in notifs)

    audit_res = await async_db.execute(
        select(AuditLog).filter(AuditLog.entity_id == apt.id, AuditLog.action == "SLOT_LOCK_EXPIRED")
    )
    assert audit_res.scalars().first() is not None


@pytest.mark.asyncio
async def test_reminder_jobs_are_idempotent_and_respect_cancellation(async_db: AsyncSession):
    pat_user, doc_user, _, _, apt = await _seed_users_and_appointment(
        async_db, status=AppointmentStatus.CONFIRMED
    )
    await schedule_appointment_reminders(async_db, apt)
    await schedule_appointment_reminders(async_db, apt)  # duplicate schedule call
    await async_db.commit()

    jobs = (
        await async_db.execute(
            select(AutomationJob).filter(AutomationJob.entity_id == apt.id)
        )
    ).scalars().all()
    assert len(jobs) == 2  # 1h and 5m (visit is 2h ahead)

    # Cancel reminders
    cancelled = await cancel_jobs_for_entity(async_db, "Appointment", apt.id)
    assert cancelled == 2


@pytest.mark.asyncio
async def test_notification_preferences_and_ai_agent_db_tools(async_db: AsyncSession):
    pat_user, _, _, doctor, _ = await _seed_users_and_appointment(
        async_db, status=AppointmentStatus.CONFIRMED
    )
    async_db.add(
        NotificationPreference(user_id=pat_user.id, in_app_enabled=True, email_enabled=False)
    )
    await async_db.commit()

    notif = await create_and_dispatch_notification(
        db=async_db,
        user_id=pat_user.id,
        notification_type="test.alert",
        title="Test Alert",
        body="Body text",
        commit=True,
    )
    assert notif is not None
    assert notif.status == NotificationStatus.SENT

    all_notifs = (
        await async_db.execute(select(Notification).filter(Notification.user_id == pat_user.id))
    ).scalars().all()
    assert len(all_notifs) == 1  # only in-app since email disabled

    # Test AI agent with real DB tools & persistence
    response = await run_ai_agent_chat(
        AIChatRequest(message="I have a skin rash on my arm"),
        current_user=pat_user,
        db=async_db,
    )
    assert response.conversation_id is not None
    assert response.recommended_speciality_code == "DERMA"
    assert len(response.recommended_doctors) == 1
    assert response.recommended_doctors[0]["id"] == doctor.id
    assert response.booking_proposal is not None
    assert response.booking_proposal["requires_confirmation"] is True

    msgs = (
        await async_db.execute(
            select(AIMessage).filter(AIMessage.conversation_id == response.conversation_id)
        )
    ).scalars().all()
    assert len(msgs) == 2


@pytest.mark.asyncio
async def test_participant_access_control(async_db: AsyncSession):
    pat_user, _, _, _, apt = await _seed_users_and_appointment(async_db)
    outsider = User(
        id="outsider-user",
        email="other@test.com",
        phone_number="+910000000099",
        hashed_password="hash",
        full_name="Other",
        role=UserRole.PATIENT,
    )
    ensure_appointment_participant(apt, pat_user)  # allowed
    with pytest.raises(HTTPException) as err:
        ensure_appointment_participant(apt, outsider)
    assert err.value.status_code == 403


@pytest.mark.asyncio
async def test_ai_agent_reads_uploaded_hospital_records(async_db: AsyncSession):
    pat_user, _, patient, _, _ = await _seed_users_and_appointment(async_db)
    async_db.add(
        MedicalRecord(
            patient_id=patient.id,
            title="Cardiac Discharge Summary",
            record_type="Discharge Summary",
            hospital_name="Apollo Hospitals",
            doctor_name="Dr. Meera",
            report_date="2026-10-01",
            notes="Normal sinus rhythm; continue follow-up",
            file_path="/static-files/records/test.pdf",
            file_size_bytes=120,
            mime_type="application/pdf",
        )
    )
    await async_db.commit()

    response = await run_ai_agent_chat(
        AIChatRequest(message="Can you check my uploaded hospital reports?"),
        current_user=pat_user,
        db=async_db,
    )
    assert "Cardiac Discharge Summary" in response.reply
    assert "Apollo Hospitals" in response.reply
