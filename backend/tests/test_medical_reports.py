import io
from datetime import datetime, timedelta

import pytest
from fastapi import HTTPException, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.future import select
from starlette.datastructures import Headers

from app.appointments.routes import get_appointment_patient_medical_reports
from app.config import settings
from app.database.session import Base
from app.doctors.routes import get_assigned_patient_medical_reports
from app.models.all_models import (
    Appointment,
    AppointmentStatus,
    AuditLog,
    Doctor,
    DoctorVerificationStatus,
    Patient,
    Speciality,
    User,
    UserRole,
)
from app.patients.routes import (
    MAX_REPORT_FILE_SIZE_BYTES,
    delete_patient_medical_record,
    download_patient_medical_record,
    get_medical_record_metadata,
    list_patient_medical_records,
    update_patient_medical_record,
    upload_patient_medical_record,
)
from app.schemas.all_schemas import MedicalRecordUpdate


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
        phone_number="+910000000101",
        hashed_password="hash",
        full_name="Priya Kannan",
        role=UserRole.PATIENT,
        is_verified=True,
    )
    pat2_user = User(
        email="pat2@test.com",
        phone_number="+910000000102",
        hashed_password="hash",
        full_name="Other Patient",
        role=UserRole.PATIENT,
        is_verified=True,
    )
    doc1_user = User(
        email="doc1@test.com",
        phone_number="+910000000201",
        hashed_password="hash",
        full_name="Dr. Assigned",
        role=UserRole.DOCTOR,
        is_verified=True,
    )
    doc2_user = User(
        email="doc2@test.com",
        phone_number="+910000000202",
        hashed_password="hash",
        full_name="Dr. Unrelated",
        role=UserRole.DOCTOR,
        is_verified=True,
    )
    db.add_all([pat1_user, pat2_user, doc1_user, doc2_user])
    await db.flush()

    spec = Speciality(name="General Medicine", code="GENMED", description="General care")
    db.add(spec)
    await db.flush()

    pat1 = Patient(user_id=pat1_user.id, blood_group="B+")
    pat2 = Patient(user_id=pat2_user.id, blood_group="O+")
    doc1 = Doctor(
        user_id=doc1_user.id,
        speciality_id=spec.id,
        medical_license_number="LIC-MED-1",
        license_council="DMC",
        qualifications="MBBS, MD",
        years_of_experience=10,
        consultation_fee=400.0,
        verification_status=DoctorVerificationStatus.VERIFIED,
    )
    doc2 = Doctor(
        user_id=doc2_user.id,
        speciality_id=spec.id,
        medical_license_number="LIC-MED-2",
        license_council="TMC",
        qualifications="MBBS, MD",
        years_of_experience=6,
        consultation_fee=500.0,
        verification_status=DoctorVerificationStatus.VERIFIED,
    )
    db.add_all([pat1, pat2, doc1, doc2])
    await db.flush()

    visit_dt = datetime.utcnow() + timedelta(hours=3)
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
    return pat1_user, pat2_user, doc1_user, doc2_user, pat1, pat2, doc1, doc2, apt


@pytest.mark.asyncio
async def test_patient_upload_list_update_download_delete_and_audit(async_db: AsyncSession):
    pat1_user, _, _, _, pat1, _, _, _, _ = await _seed_clinic(async_db)

    pdf_file = _make_upload("cbc_report.pdf", b"%PDF-1.4 sample blood report", "application/pdf")
    uploaded = await upload_patient_medical_record(
        title="Complete Blood Count",
        record_type="Blood Test",
        hospital_name="Apollo Labs",
        doctor_name="Dr. Lab",
        report_date="2026-11-28",
        notes="Hemoglobin 13.8 g/dL",
        file=pdf_file,
        current_user=pat1_user,
        db=async_db,
    )

    assert uploaded.patient_id == pat1.id
    assert uploaded.file_path.startswith("private_records/")
    assert not uploaded.file_path.startswith("/static-files/")
    assert uploaded.mime_type == "application/pdf"

    listed = await list_patient_medical_records(current_user=pat1_user, db=async_db)
    assert len(listed) == 1
    assert listed[0].title == "Complete Blood Count"

    updated = await update_patient_medical_record(
        uploaded.id,
        MedicalRecordUpdate(title="Updated CBC Report", description="Updated notes"),
        current_user=pat1_user,
        db=async_db,
    )
    assert updated.title == "Updated CBC Report"
    assert updated.notes == "Updated notes"

    dl_response = await download_patient_medical_record(
        uploaded.id,
        inline=False,
        current_user=pat1_user,
        db=async_db,
    )
    assert dl_response.media_type == "application/pdf"

    del_res = await delete_patient_medical_record(uploaded.id, current_user=pat1_user, db=async_db)
    assert del_res == {"message": "Medical record deleted"}

    logs = (
        await async_db.execute(select(AuditLog).order_by(AuditLog.created_at.asc()))
    ).scalars().all()
    actions = [log.action for log in logs]
    assert "MEDICAL_RECORD_UPLOADED" in actions
    assert "MEDICAL_RECORD_UPDATED" in actions
    assert "MEDICAL_RECORD_DELETED" in actions


@pytest.mark.asyncio
async def test_assigned_doctor_can_access_reports_before_and_after_booking(async_db: AsyncSession):
    pat1_user, _, doc1_user, doc2_user, pat1, _, _, _, apt = await _seed_clinic(async_db)

    # Older report
    png_bytes = b"\x89PNG\r\n\x1a\n" + b"0" * 32
    rec_old = await upload_patient_medical_record(
        title="Chest X-Ray",
        record_type="X-Ray",
        hospital_name="City Diagnostics",
        report_date="2026-10-01",
        notes="Clear lung fields",
        file=_make_upload("xray.png", png_bytes, "image/png"),
        current_user=pat1_user,
        db=async_db,
    )
    # Newer report
    jpg_bytes = b"\xff\xd8\xff\xe0" + b"1" * 32
    rec_new = await upload_patient_medical_record(
        title="Brain MRI Scan",
        record_type="MRI",
        hospital_name="Metro Imaging",
        report_date="2026-12-01",
        notes="Normal study",
        file=_make_upload("mri.jpg", jpg_bytes, "image/jpeg"),
        current_user=pat1_user,
        db=async_db,
    )

    apt_reports = await get_appointment_patient_medical_reports(
        apt.id,
        current_user=doc1_user,
        db=async_db,
    )
    assert [r.id for r in apt_reports] == [rec_new.id, rec_old.id]

    doc_reports = await get_assigned_patient_medical_reports(
        pat1.id,
        current_user=doc1_user,
        db=async_db,
    )
    assert len(doc_reports) == 2

    dl = await download_patient_medical_record(
        rec_new.id,
        inline=True,
        current_user=doc1_user,
        db=async_db,
    )
    assert dl.media_type == "image/jpeg"

    # Unrelated doctor must be blocked with 403 everywhere
    with pytest.raises(HTTPException) as err1:
        await get_appointment_patient_medical_reports(apt.id, current_user=doc2_user, db=async_db)
    assert err1.value.status_code == 403

    with pytest.raises(HTTPException) as err2:
        await get_assigned_patient_medical_reports(pat1.id, current_user=doc2_user, db=async_db)
    assert err2.value.status_code == 403

    with pytest.raises(HTTPException) as err3:
        await get_medical_record_metadata(rec_new.id, current_user=doc2_user, db=async_db)
    assert err3.value.status_code == 403

    with pytest.raises(HTTPException) as err4:
        await download_patient_medical_record(rec_new.id, inline=False, current_user=doc2_user, db=async_db)
    assert err4.value.status_code == 403


@pytest.mark.asyncio
async def test_other_patient_cannot_access_modify_or_delete_reports(async_db: AsyncSession):
    pat1_user, pat2_user, _, _, _, _, _, _, _ = await _seed_clinic(async_db)
    rec = await upload_patient_medical_record(
        title="Private CT Scan",
        record_type="CT Scan",
        hospital_name="Apollo",
        report_date="2026-11-15",
        file=_make_upload("ct.pdf", b"%PDF-1.4 ct", "application/pdf"),
        current_user=pat1_user,
        db=async_db,
    )

    for fn in (
        get_medical_record_metadata(rec.id, current_user=pat2_user, db=async_db),
        download_patient_medical_record(rec.id, inline=False, current_user=pat2_user, db=async_db),
        update_patient_medical_record(
            rec.id,
            MedicalRecordUpdate(title="Tampered"),
            current_user=pat2_user,
            db=async_db,
        ),
        delete_patient_medical_record(rec.id, current_user=pat2_user, db=async_db),
    ):
        with pytest.raises(HTTPException) as err:
            await fn
        assert err.value.status_code == 403


@pytest.mark.asyncio
async def test_invalid_report_files_are_rejected(async_db: AsyncSession):
    pat1_user, _, _, _, _, _, _, _, _ = await _seed_clinic(async_db)

    with pytest.raises(HTTPException) as bad_ext:
        await upload_patient_medical_record(
            title="Invalid Script",
            record_type="Other",
            file=_make_upload("malware.exe", b"MZ...", "application/octet-stream"),
            current_user=pat1_user,
            db=async_db,
        )
    assert bad_ext.value.status_code == 400

    with pytest.raises(HTTPException) as bad_magic:
        await upload_patient_medical_record(
            title="Fake PDF",
            record_type="Lab Report",
            file=_make_upload("fake.pdf", b"not-actually-pdf", "application/pdf"),
            current_user=pat1_user,
            db=async_db,
        )
    assert bad_magic.value.status_code == 400

    with pytest.raises(HTTPException) as oversized:
        await upload_patient_medical_record(
            title="Huge File",
            record_type="MRI",
            file=_make_upload(
                "huge.pdf",
                b"%PDF-1.4" + b"0" * (MAX_REPORT_FILE_SIZE_BYTES + 1),
                "application/pdf",
            ),
            current_user=pat1_user,
            db=async_db,
        )
    assert oversized.value.status_code == 413
