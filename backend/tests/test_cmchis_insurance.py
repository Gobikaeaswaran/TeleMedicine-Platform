import io
from datetime import datetime, timedelta

import pytest
from fastapi import HTTPException, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.future import select
from starlette.datastructures import Headers

from app.admin.routes import list_cmchis_cards, verify_or_reject_cmchis_card
from app.appointments.routes import get_appointment_patient_cmchis_card
from app.config import settings
from app.database.session import Base
from app.doctors.routes import get_assigned_patient_cmchis_card
from app.models.all_models import (
    Appointment,
    AppointmentStatus,
    AuditLog,
    Doctor,
    DoctorVerificationStatus,
    InsuranceVerificationStatus,
    Patient,
    Speciality,
    User,
    UserRole,
)
from app.patients.routes import (
    delete_my_cmchis_card,
    download_cmchis_card_file_authorized,
    download_my_cmchis_card_file,
    get_my_cmchis_card,
    update_cmchis_card,
    upload_cmchis_card,
)
from app.schemas.all_schemas import InsuranceVerificationRequest


@pytest.fixture
async def async_db(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "UPLOAD_DIR", str(tmp_path))
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    Session = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)
    async with Session() as session:
        yield session
    await engine.dispose()


def _make_upload(filename: str, content: bytes, content_type: str) -> UploadFile:
    headers = Headers({"content-type": content_type})
    return UploadFile(filename=filename, file=io.BytesIO(content), headers=headers)


async def _seed_clinic(db: AsyncSession):
    pat1_user = User(
        email="pat1@test.com",
        phone_number="+919876543210",
        hashed_password="hash",
        full_name="Priya Kannan",
        role=UserRole.PATIENT,
        is_verified=True,
    )
    pat2_user = User(
        email="pat2@test.com",
        phone_number="+919876543211",
        hashed_password="hash",
        full_name="Other Patient",
        role=UserRole.PATIENT,
        is_verified=True,
    )
    doc1_user = User(
        email="doc1@test.com",
        phone_number="+919123456780",
        hashed_password="hash",
        full_name="Dr. Assigned",
        role=UserRole.DOCTOR,
        is_verified=True,
    )
    doc2_user = User(
        email="doc2@test.com",
        phone_number="+919123456781",
        hashed_password="hash",
        full_name="Dr. Unrelated",
        role=UserRole.DOCTOR,
        is_verified=True,
    )
    admin_user = User(
        email="admin@test.com",
        phone_number="+919123456799",
        hashed_password="hash",
        full_name="Portal Admin",
        role=UserRole.ADMIN,
        is_verified=True,
    )
    db.add_all([pat1_user, pat2_user, doc1_user, doc2_user, admin_user])
    await db.flush()

    spec = Speciality(name="General Medicine", code="GENMED", description="General care")
    db.add(spec)
    await db.flush()

    pat1 = Patient(user_id=pat1_user.id, blood_group="B+")
    pat2 = Patient(user_id=pat2_user.id, blood_group="O+")
    doc1 = Doctor(
        user_id=doc1_user.id,
        speciality_id=spec.id,
        medical_license_number="LIC-INS-1",
        license_council="TMC",
        qualifications="MBBS, MD",
        years_of_experience=10,
        consultation_fee=400.0,
        verification_status=DoctorVerificationStatus.VERIFIED,
    )
    doc2 = Doctor(
        user_id=doc2_user.id,
        speciality_id=spec.id,
        medical_license_number="LIC-INS-2",
        license_council="TMC",
        qualifications="MBBS, MD",
        years_of_experience=6,
        consultation_fee=500.0,
        verification_status=DoctorVerificationStatus.VERIFIED,
    )
    db.add_all([pat1, pat2, doc1, doc2])
    await db.flush()

    visit_dt = datetime.utcnow() + timedelta(hours=4)
    apt = Appointment(
        patient_id=pat1.id,
        doctor_id=doc1.id,
        appointment_date=visit_dt.strftime("%Y-%m-%d"),
        start_time="10:00",
        end_time="10:30",
        status=AppointmentStatus.CONFIRMED,
    )
    db.add(apt)
    await db.commit()
    return pat1_user, pat2_user, doc1_user, doc2_user, admin_user, pat1, pat2, doc1, doc2, apt


@pytest.mark.asyncio
async def test_patient_cmchis_upload_preview_replace_and_persistence(async_db: AsyncSession):
    pat1_user, _, _, _, _, pat1, _, _, _, _ = await _seed_clinic(async_db)

    jpg_bytes = b"\xff\xd8\xff\xe0" + b"cmchis-card-image"
    uploaded = await upload_cmchis_card(
        cardholder_name="Priya Kannan",
        card_number="0133100199994521",
        family_card_number="TN3300112288",
        expiry_date="2028-12-31",
        scheme_name="CMCHIS",
        file=_make_upload("cmchis.jpg", jpg_bytes, "image/jpeg"),
        current_user=pat1_user,
        db=async_db,
    )

    assert uploaded.patient_id == pat1.id
    assert uploaded.scheme_name == "CMCHIS"
    assert uploaded.card_number_masked == "XXXX-XXXX-XXXX-4521"
    assert uploaded.family_card_number_masked == "XXXX-XXXX-2288"
    assert uploaded.verification_status == InsuranceVerificationStatus.PENDING
    assert len(uploaded.verification_history) == 1

    # Card remains available across subsequent fetches (simulating logout & login)
    fetched = await get_my_cmchis_card(current_user=pat1_user, db=async_db)
    assert fetched is not None
    assert fetched.id == uploaded.id
    assert fetched.card_number_masked == "XXXX-XXXX-XXXX-4521"

    # Preview own file works
    file_resp = await download_my_cmchis_card_file(inline=True, current_user=pat1_user, db=async_db)
    assert file_resp.media_type == "image/jpeg"

    # Patient cannot change own verification status
    with pytest.raises(HTTPException) as status_err:
        await update_cmchis_card(
            verification_status="verified",
            current_user=pat1_user,
            db=async_db,
        )
    assert status_err.value.status_code == 403

    # Patient can replace image / update details with PDF
    pdf_bytes = b"%PDF-1.4 cmchis replacement"
    replaced = await update_cmchis_card(
        cardholder_name="Priya K",
        card_number="0133100199999988",
        file=_make_upload("cmchis_new.pdf", pdf_bytes, "application/pdf"),
        current_user=pat1_user,
        db=async_db,
    )
    assert replaced.cardholder_name == "Priya K"
    assert replaced.card_number_masked.endswith("9988")
    assert replaced.mime_type == "application/pdf"
    assert replaced.verification_status == InsuranceVerificationStatus.PENDING
    assert len(replaced.verification_history) == 2

    # Invalid extension is rejected
    with pytest.raises(HTTPException) as bad_file:
        await upload_cmchis_card(
            cardholder_name="Priya K",
            card_number="12345678",
            file=_make_upload("script.exe", b"MZ...", "application/octet-stream"),
            current_user=pat1_user,
            db=async_db,
        )
    assert bad_file.value.status_code == 400


@pytest.mark.asyncio
async def test_doctor_admin_and_unauthorized_access_for_cmchis_card(async_db: AsyncSession):
    pat1_user, pat2_user, doc1_user, doc2_user, admin_user, pat1, _, _, _, apt = await _seed_clinic(async_db)

    png_bytes = b"\x89PNG\r\n\x1a\n" + b"cmchis-png-card"
    card = await upload_cmchis_card(
        cardholder_name="Priya Kannan",
        card_number="0133100188887777",
        scheme_name="CMCHIS",
        file=_make_upload("card.png", png_bytes, "image/png"),
        current_user=pat1_user,
        db=async_db,
    )

    # Assigned doctor can view card via appointment or patient endpoint and preview image
    apt_card = await get_appointment_patient_cmchis_card(apt.id, current_user=doc1_user, db=async_db)
    assert apt_card is not None
    assert apt_card.card_number_masked.endswith("7777")

    doc_card = await get_assigned_patient_cmchis_card(pat1.id, current_user=doc1_user, db=async_db)
    assert doc_card is not None

    doc_file = await download_cmchis_card_file_authorized(card.id, inline=True, current_user=doc1_user, db=async_db)
    assert doc_file.media_type == "image/png"

    # Unrelated doctor and other patient MUST be blocked (403)
    for denied in (
        get_appointment_patient_cmchis_card(apt.id, current_user=doc2_user, db=async_db),
        get_assigned_patient_cmchis_card(pat1.id, current_user=doc2_user, db=async_db),
        download_cmchis_card_file_authorized(card.id, inline=True, current_user=doc2_user, db=async_db),
        download_cmchis_card_file_authorized(card.id, inline=True, current_user=pat2_user, db=async_db),
    ):
        with pytest.raises(HTTPException) as err:
            await denied
        assert err.value.status_code == 403

    # Admin lists and rejects without reason -> 400
    cards = await list_cmchis_cards(status=InsuranceVerificationStatus.PENDING, current_user=admin_user, db=async_db)
    assert len(cards) == 1

    with pytest.raises(HTTPException) as missing_reason:
        await verify_or_reject_cmchis_card(
            card.id,
            InsuranceVerificationRequest(action="reject", rejection_reason=""),
            current_user=admin_user,
            db=async_db,
        )
    assert missing_reason.value.status_code == 400

    rejected = await verify_or_reject_cmchis_card(
        card.id,
        InsuranceVerificationRequest(action="reject", rejection_reason="Blurry card photo"),
        current_user=admin_user,
        db=async_db,
    )
    assert rejected.verification_status == InsuranceVerificationStatus.REJECTED
    assert rejected.rejection_reason == "Blurry card photo"

    verified = await verify_or_reject_cmchis_card(
        card.id,
        InsuranceVerificationRequest(action="verify"),
        current_user=admin_user,
        db=async_db,
    )
    assert verified.verification_status == InsuranceVerificationStatus.VERIFIED
    assert verified.rejection_reason is None
    assert len(verified.verification_history) == 3

    del_res = await delete_my_cmchis_card(current_user=pat1_user, db=async_db)
    assert del_res == {"message": "CMCHIS card deleted"}

    logs = (await async_db.execute(select(AuditLog))).scalars().all()
    actions = {l.action for l in logs}
    assert {"CMCHIS_CARD_UPLOADED", "CMCHIS_CARD_REJECTED", "CMCHIS_CARD_VERIFIED", "CMCHIS_CARD_DELETED"}.issubset(actions)
