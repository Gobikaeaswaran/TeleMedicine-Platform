import hashlib
import hmac
import os
import re
import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List, Optional
from app.config import settings
from app.database.session import get_db
from app.models.all_models import (
    User, Patient, MedicalRecord, PatientInsuranceCard, AuditLog,
    UserRole, InsuranceVerificationStatus,
)
from app.schemas.all_schemas import (
    PatientResponse,
    PatientProfileUpdate,
    MedicalRecordResponse,
    MedicalRecordUpdate,
    InsuranceCardResponse,
)
from app.auth.security import (
    get_current_user,
    require_role,
    ensure_medical_record_access,
    ensure_insurance_card_access,
)

router = APIRouter()

ALLOWED_REPORT_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
ALLOWED_REPORT_MIME_TYPES = {"application/pdf", "image/jpeg", "image/jpg", "image/png"}
MAX_REPORT_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB


def _private_records_dir() -> str:
    path = os.path.join(settings.UPLOAD_DIR, "private_records")
    os.makedirs(path, exist_ok=True)
    return path


def _resolve_record_file_path(record: MedicalRecord) -> Optional[str]:
    filename = os.path.basename(record.file_path or "")
    if not filename:
        return None
    for folder in ("private_records", "records"):
        candidate = os.path.join(settings.UPLOAD_DIR, folder, filename)
        if os.path.exists(candidate):
            return candidate
    return None


def _validate_report_upload(file: UploadFile, content: bytes) -> tuple[str, str]:
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_REPORT_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Only PDF, JPG, JPEG, and PNG reports are allowed.",
        )

    mime = (file.content_type or "").lower().split(";")[0].strip()
    if mime and mime not in ALLOWED_REPORT_MIME_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Invalid MIME type. Only PDF, JPG, JPEG, and PNG files are allowed.",
        )

    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded report file is empty.")
    if len(content) > MAX_REPORT_FILE_SIZE_BYTES:
        raise HTTPException(status_code=413, detail="Report file exceeds the 10 MB maximum size limit.")

    # Verify magic bytes match declared extension
    if ext == ".pdf" and not content.startswith(b"%PDF-"):
        raise HTTPException(status_code=400, detail="File content does not match a valid PDF document.")
    if ext == ".png" and not content.startswith(b"\x89PNG\r\n\x1a\n"):
        raise HTTPException(status_code=400, detail="File content does not match a valid PNG image.")
    if ext in {".jpg", ".jpeg"} and not content.startswith(b"\xff\xd8\xff"):
        raise HTTPException(status_code=400, detail="File content does not match a valid JPEG image.")

    normalized_mime = (
        "application/pdf"
        if ext == ".pdf"
        else "image/png"
        if ext == ".png"
        else "image/jpeg"
    )
    return ext, normalized_mime


def _private_insurance_dir() -> str:
    path = os.path.join(settings.UPLOAD_DIR, "private_insurance")
    os.makedirs(path, exist_ok=True)
    return path


def _resolve_insurance_file_path(card: PatientInsuranceCard) -> Optional[str]:
    filename = os.path.basename(card.file_path or "")
    if not filename:
        return None
    candidate = os.path.join(settings.UPLOAD_DIR, "private_insurance", filename)
    if os.path.exists(candidate):
        return candidate
    return None


def mask_insurance_number(raw_number: Optional[str]) -> str:
    clean = re.sub(r"[\s-]+", "", (raw_number or "").strip())
    if len(clean) <= 4:
        return "XXXX-" + (clean or "0000")
    last4 = clean[-4:]
    prefix_len = max(4, len(clean) - 4)
    groups = [
        "XXXX"
        for _ in range(max(1, (prefix_len + 3) // 4))
    ]
    return f"{'-'.join(groups)}-{last4}"


def hash_insurance_number(raw_number: str) -> str:
    clean = re.sub(r"[\s-]+", "", raw_number.strip()).upper()
    return hmac.new(
        settings.SECRET_KEY.encode("utf-8"),
        clean.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def serialize_insurance_card(card: PatientInsuranceCard) -> InsuranceCardResponse:
    patient_name = (
        card.patient.user.full_name
        if getattr(card, "patient", None) and getattr(card.patient, "user", None)
        else card.cardholder_name
    )
    return InsuranceCardResponse(
        id=card.id,
        patient_id=card.patient_id,
        patient_name=patient_name,
        scheme_name=card.scheme_name,
        cardholder_name=card.cardholder_name,
        card_number_masked=card.card_number_masked,
        family_card_number_masked=card.family_card_number_masked,
        expiry_date=card.expiry_date,
        original_filename=card.original_filename,
        file_size_bytes=card.file_size_bytes,
        mime_type=card.mime_type,
        verification_status=card.verification_status,
        rejection_reason=card.rejection_reason,
        verified_at=card.verified_at,
        verification_history=list(card.verification_history or []),
        created_at=card.created_at,
        updated_at=card.updated_at,
    )

@router.get("/profile", response_model=PatientResponse)
async def get_patient_profile(
    current_user: User = Depends(require_role(UserRole.PATIENT)),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Patient)
        .options(selectinload(Patient.user))
        .filter(Patient.user_id == current_user.id)
    )
    patient = result.scalars().first()
    if not patient:
        # Create profile if not yet created
        patient = Patient(user_id=current_user.id)
        db.add(patient)
        await db.commit()
        await db.refresh(patient)
    return patient

@router.put("/profile", response_model=PatientResponse)
async def update_patient_profile(
    profile_data: PatientProfileUpdate,
    current_user: User = Depends(require_role(UserRole.PATIENT)),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Patient)
        .options(selectinload(Patient.user))
        .filter(Patient.user_id == current_user.id)
    )
    patient = result.scalars().first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")

    for key, value in profile_data.model_dump(exclude_unset=True).items():
        setattr(patient, key, value)

    await db.commit()
    await db.refresh(patient)
    return patient


@router.get("/records", response_model=List[MedicalRecordResponse])
async def list_patient_medical_records(
    current_user: User = Depends(require_role(UserRole.PATIENT)),
    db: AsyncSession = Depends(get_db)
):
    pat_res = await db.execute(select(Patient).filter(Patient.user_id == current_user.id))
    patient = pat_res.scalars().first()
    if not patient:
        return []

    records_res = await db.execute(
        select(MedicalRecord)
        .filter(MedicalRecord.patient_id == patient.id)
        .order_by(MedicalRecord.report_date.desc(), MedicalRecord.created_at.desc())
    )
    return records_res.scalars().all()


@router.post("/records", response_model=MedicalRecordResponse, status_code=201)
async def upload_patient_medical_record(
    title: str = Form(...),
    record_type: str = Form("Lab Report"),
    hospital_name: Optional[str] = Form(None),
    doctor_name: Optional[str] = Form(None),
    report_date: Optional[str] = Form(None),
    notes: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    file: UploadFile = File(...),
    current_user: User = Depends(require_role(UserRole.PATIENT)),
    db: AsyncSession = Depends(get_db)
):
    pat_res = await db.execute(select(Patient).filter(Patient.user_id == current_user.id))
    patient = pat_res.scalars().first()
    if not patient:
        patient = Patient(user_id=current_user.id)
        db.add(patient)
        await db.flush()

    content = await file.read()
    safe_ext, normalized_mime = _validate_report_upload(file, content)
    stored_name = f"rec_{uuid.uuid4().hex}{safe_ext}"
    stored_path = os.path.join(_private_records_dir(), stored_name)
    with open(stored_path, "wb") as out_file:
        out_file.write(content)

    clean_notes = (description if description is not None else notes)
    clean_notes = clean_notes.strip() if clean_notes else None
    clean_title = title.strip() if title else os.path.splitext(os.path.basename(file.filename or "Medical Report"))[0]

    record = MedicalRecord(
        patient_id=patient.id,
        title=clean_title or "Medical Report",
        record_type=record_type.strip() or "Other",
        hospital_name=hospital_name.strip() if hospital_name else None,
        doctor_name=doctor_name.strip() if doctor_name else None,
        report_date=report_date.strip() if report_date else datetime.utcnow().strftime("%Y-%m-%d"),
        notes=clean_notes,
        file_path=f"private_records/{stored_name}",
        original_filename=os.path.basename(file.filename or stored_name),
        file_size_bytes=len(content),
        mime_type=normalized_mime,
    )
    db.add(record)
    await db.flush()
    db.add(
        AuditLog(
            user_id=current_user.id,
            action="MEDICAL_RECORD_UPLOADED",
            entity_type="MedicalRecord",
            entity_id=record.id,
            details=f"Uploaded '{record.title}' ({record.record_type}) from {record.hospital_name or 'external hospital'}",
        )
    )
    await db.commit()
    await db.refresh(record)
    return record


@router.get("/records/{record_id}", response_model=MedicalRecordResponse)
async def get_medical_record_metadata(
    record_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    rec_res = await db.execute(
        select(MedicalRecord)
        .options(selectinload(MedicalRecord.patient))
        .filter(MedicalRecord.id == record_id)
    )
    record = rec_res.scalars().first()
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")

    await ensure_medical_record_access(db, record, current_user)
    return record


@router.put("/records/{record_id}", response_model=MedicalRecordResponse)
@router.patch("/records/{record_id}", response_model=MedicalRecordResponse)
async def update_patient_medical_record(
    record_id: str,
    update_in: MedicalRecordUpdate,
    current_user: User = Depends(require_role(UserRole.PATIENT)),
    db: AsyncSession = Depends(get_db),
):
    rec_res = await db.execute(
        select(MedicalRecord)
        .options(selectinload(MedicalRecord.patient))
        .filter(MedicalRecord.id == record_id)
    )
    record = rec_res.scalars().first()
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")

    if current_user.role != UserRole.ADMIN and (not record.patient or record.patient.user_id != current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized to update another patient's medical report")

    data = update_in.model_dump(exclude_unset=True)
    if "description" in data and "notes" not in data:
        data["notes"] = data.pop("description")
    else:
        data.pop("description", None)

    for key, val in data.items():
        if isinstance(val, str):
            val = val.strip()
        setattr(record, key, val)
    record.updated_at = datetime.utcnow()

    db.add(
        AuditLog(
            user_id=current_user.id,
            action="MEDICAL_RECORD_UPDATED",
            entity_type="MedicalRecord",
            entity_id=record.id,
            details=f"Updated metadata for '{record.title}' ({record.record_type})",
        )
    )
    await db.commit()
    await db.refresh(record)
    return record


@router.get("/records/{record_id}/download")
@router.get("/records/{record_id}/file")
async def download_patient_medical_record(
    record_id: str,
    inline: bool = Query(default=False),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    rec_res = await db.execute(
        select(MedicalRecord)
        .options(selectinload(MedicalRecord.patient))
        .filter(MedicalRecord.id == record_id)
    )
    record = rec_res.scalars().first()
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")

    await ensure_medical_record_access(db, record, current_user)

    full_path = _resolve_record_file_path(record)
    if not full_path:
        raise HTTPException(status_code=404, detail="Record file missing on server")

    download_name = record.original_filename or f"{record.title}_{os.path.basename(full_path)}"
    disposition = "inline" if inline else "attachment"
    return FileResponse(
        full_path,
        media_type=record.mime_type,
        filename=download_name,
        content_disposition_type=disposition,
    )


@router.delete("/records/{record_id}")
async def delete_patient_medical_record(
    record_id: str,
    current_user: User = Depends(require_role(UserRole.PATIENT)),
    db: AsyncSession = Depends(get_db),
):
    rec_res = await db.execute(
        select(MedicalRecord)
        .options(selectinload(MedicalRecord.patient))
        .filter(MedicalRecord.id == record_id)
    )
    record = rec_res.scalars().first()
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")

    if current_user.role != UserRole.ADMIN and (not record.patient or record.patient.user_id != current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized to delete another patient's medical report")

    full_path = _resolve_record_file_path(record)
    if full_path and os.path.exists(full_path):
        try:
            os.remove(full_path)
        except OSError:
            pass

    deleted_title = record.title
    deleted_id = record.id
    await db.delete(record)
    db.add(
        AuditLog(
            user_id=current_user.id,
            action="MEDICAL_RECORD_DELETED",
            entity_type="MedicalRecord",
            entity_id=deleted_id,
            details=f"Deleted medical report '{deleted_title}'",
        )
    )
    await db.commit()
    return {"message": "Medical record deleted"}


# ─────────────────────────────────────────────────────────────
# CMCHIS Health Insurance Card Endpoints
# ─────────────────────────────────────────────────────────────

@router.get("/cmchis-card", response_model=Optional[InsuranceCardResponse])
async def get_my_cmchis_card(
    current_user: User = Depends(require_role(UserRole.PATIENT)),
    db: AsyncSession = Depends(get_db),
):
    pat_res = await db.execute(select(Patient).filter(Patient.user_id == current_user.id))
    patient = pat_res.scalars().first()
    if not patient:
        return None

    card_res = await db.execute(
        select(PatientInsuranceCard)
        .options(selectinload(PatientInsuranceCard.patient).selectinload(Patient.user))
        .filter(PatientInsuranceCard.patient_id == patient.id)
    )
    card = card_res.scalars().first()
    return serialize_insurance_card(card) if card else None


@router.post("/cmchis-card", response_model=InsuranceCardResponse, status_code=201)
async def upload_cmchis_card(
    cardholder_name: str = Form(...),
    card_number: str = Form(...),
    family_card_number: Optional[str] = Form(None),
    expiry_date: Optional[str] = Form(None),
    scheme_name: str = Form("CMCHIS"),
    file: UploadFile = File(...),
    current_user: User = Depends(require_role(UserRole.PATIENT)),
    db: AsyncSession = Depends(get_db),
):
    pat_res = await db.execute(select(Patient).filter(Patient.user_id == current_user.id))
    patient = pat_res.scalars().first()
    if not patient:
        patient = Patient(user_id=current_user.id)
        db.add(patient)
        await db.flush()

    clean_holder = cardholder_name.strip()
    clean_card_no = re.sub(r"[\s-]+", "", card_number.strip())
    if not clean_holder:
        raise HTTPException(status_code=400, detail="Cardholder name is required.")
    if len(clean_card_no) < 4:
        raise HTTPException(status_code=400, detail="CMCHIS card number must contain at least 4 characters.")

    content = await file.read()
    safe_ext, normalized_mime = _validate_report_upload(file, content)
    stored_name = f"cmchis_{uuid.uuid4().hex}{safe_ext}"
    stored_path = os.path.join(_private_insurance_dir(), stored_name)
    with open(stored_path, "wb") as out_file:
        out_file.write(content)

    existing_res = await db.execute(
        select(PatientInsuranceCard)
        .options(selectinload(PatientInsuranceCard.patient).selectinload(Patient.user))
        .filter(PatientInsuranceCard.patient_id == patient.id)
    )
    card = existing_res.scalars().first()
    now = datetime.utcnow()
    history_entry = {
        "status": InsuranceVerificationStatus.PENDING.value,
        "action": "replaced" if card else "uploaded",
        "timestamp": now.isoformat(),
        "actor_id": current_user.id,
        "actor_role": UserRole.PATIENT.value,
    }

    masked_card = mask_insurance_number(card_number)
    hashed_card = hash_insurance_number(card_number)
    masked_family = mask_insurance_number(family_card_number) if (family_card_number and family_card_number.strip()) else None
    clean_expiry = expiry_date.strip() if expiry_date and expiry_date.strip() else None

    if card:
        old_path = _resolve_insurance_file_path(card)
        if old_path and os.path.exists(old_path):
            try:
                os.remove(old_path)
            except OSError:
                pass
        card.scheme_name = (scheme_name or "CMCHIS").strip() or "CMCHIS"
        card.cardholder_name = clean_holder
        card.card_number_masked = masked_card
        card.card_number_hash = hashed_card
        card.family_card_number_masked = masked_family
        card.expiry_date = clean_expiry
        card.file_path = f"private_insurance/{stored_name}"
        card.original_filename = os.path.basename(file.filename or stored_name)
        card.file_size_bytes = len(content)
        card.mime_type = normalized_mime
        card.verification_status = InsuranceVerificationStatus.PENDING
        card.rejection_reason = None
        card.verified_by_user_id = None
        card.verified_at = None
        card.verification_history = list(card.verification_history or []) + [history_entry]
        card.updated_at = now
    else:
        card = PatientInsuranceCard(
            patient_id=patient.id,
            scheme_name=(scheme_name or "CMCHIS").strip() or "CMCHIS",
            cardholder_name=clean_holder,
            card_number_masked=masked_card,
            card_number_hash=hashed_card,
            family_card_number_masked=masked_family,
            expiry_date=clean_expiry,
            file_path=f"private_insurance/{stored_name}",
            original_filename=os.path.basename(file.filename or stored_name),
            file_size_bytes=len(content),
            mime_type=normalized_mime,
            verification_status=InsuranceVerificationStatus.PENDING,
            verification_history=[history_entry],
        )
        db.add(card)
        await db.flush()

    db.add(
        AuditLog(
            user_id=current_user.id,
            action="CMCHIS_CARD_UPLOADED",
            entity_type="PatientInsuranceCard",
            entity_id=card.id,
            details=f"Uploaded CMCHIS card ({card.card_number_masked}) for {card.cardholder_name}",
        )
    )
    await db.commit()
    refreshed = await db.execute(
        select(PatientInsuranceCard)
        .options(selectinload(PatientInsuranceCard.patient).selectinload(Patient.user))
        .filter(PatientInsuranceCard.id == card.id)
    )
    return serialize_insurance_card(refreshed.scalars().first())


@router.put("/cmchis-card", response_model=InsuranceCardResponse)
async def update_cmchis_card(
    cardholder_name: Optional[str] = Form(None),
    card_number: Optional[str] = Form(None),
    family_card_number: Optional[str] = Form(None),
    expiry_date: Optional[str] = Form(None),
    scheme_name: Optional[str] = Form(None),
    verification_status: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    current_user: User = Depends(require_role(UserRole.PATIENT)),
    db: AsyncSession = Depends(get_db),
):
    if verification_status is not None:
        raise HTTPException(
            status_code=403,
            detail="Patients cannot change insurance card verification status.",
        )

    pat_res = await db.execute(select(Patient).filter(Patient.user_id == current_user.id))
    patient = pat_res.scalars().first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")

    card_res = await db.execute(
        select(PatientInsuranceCard)
        .options(selectinload(PatientInsuranceCard.patient).selectinload(Patient.user))
        .filter(PatientInsuranceCard.patient_id == patient.id)
    )
    card = card_res.scalars().first()
    if not card:
        raise HTTPException(status_code=404, detail="CMCHIS card has not been uploaded yet")

    now = datetime.utcnow()
    if scheme_name is not None and scheme_name.strip():
        card.scheme_name = scheme_name.strip()
    if cardholder_name is not None and cardholder_name.strip():
        card.cardholder_name = cardholder_name.strip()
    if card_number is not None and card_number.strip():
        clean_card_no = re.sub(r"[\s-]+", "", card_number.strip())
        if len(clean_card_no) < 4:
            raise HTTPException(status_code=400, detail="CMCHIS card number must contain at least 4 characters.")
        card.card_number_masked = mask_insurance_number(card_number)
        card.card_number_hash = hash_insurance_number(card_number)
    if family_card_number is not None:
        card.family_card_number_masked = (
            mask_insurance_number(family_card_number)
            if family_card_number.strip()
            else None
        )
    if expiry_date is not None:
        card.expiry_date = expiry_date.strip() or None

    if file is not None and (file.filename or ""):
        content = await file.read()
        safe_ext, normalized_mime = _validate_report_upload(file, content)
        stored_name = f"cmchis_{uuid.uuid4().hex}{safe_ext}"
        stored_path = os.path.join(_private_insurance_dir(), stored_name)
        with open(stored_path, "wb") as out_file:
            out_file.write(content)

        old_path = _resolve_insurance_file_path(card)
        if old_path and os.path.exists(old_path):
            try:
                os.remove(old_path)
            except OSError:
                pass
        card.file_path = f"private_insurance/{stored_name}"
        card.original_filename = os.path.basename(file.filename or stored_name)
        card.file_size_bytes = len(content)
        card.mime_type = normalized_mime

    card.verification_status = InsuranceVerificationStatus.PENDING
    card.rejection_reason = None
    card.verified_by_user_id = None
    card.verified_at = None
    card.verification_history = list(card.verification_history or []) + [
        {
            "status": InsuranceVerificationStatus.PENDING.value,
            "action": "updated",
            "timestamp": now.isoformat(),
            "actor_id": current_user.id,
            "actor_role": UserRole.PATIENT.value,
        }
    ]
    card.updated_at = now

    db.add(
        AuditLog(
            user_id=current_user.id,
            action="CMCHIS_CARD_UPDATED",
            entity_type="PatientInsuranceCard",
            entity_id=card.id,
            details=f"Updated CMCHIS card details ({card.card_number_masked})",
        )
    )
    await db.commit()
    await db.refresh(card)
    return serialize_insurance_card(card)


@router.get("/cmchis-card/file")
async def download_my_cmchis_card_file(
    inline: bool = Query(default=True),
    current_user: User = Depends(require_role(UserRole.PATIENT)),
    db: AsyncSession = Depends(get_db),
):
    pat_res = await db.execute(select(Patient).filter(Patient.user_id == current_user.id))
    patient = pat_res.scalars().first()
    if not patient:
        raise HTTPException(status_code=404, detail="CMCHIS card not found")

    card_res = await db.execute(
        select(PatientInsuranceCard)
        .options(selectinload(PatientInsuranceCard.patient))
        .filter(PatientInsuranceCard.patient_id == patient.id)
    )
    card = card_res.scalars().first()
    if not card:
        raise HTTPException(status_code=404, detail="CMCHIS card not found")

    await ensure_insurance_card_access(db, card, current_user)
    full_path = _resolve_insurance_file_path(card)
    if not full_path:
        raise HTTPException(status_code=404, detail="Insurance card file missing on server")

    return FileResponse(
        full_path,
        media_type=card.mime_type,
        filename=card.original_filename or os.path.basename(full_path),
        content_disposition_type="inline" if inline else "attachment",
    )


@router.get("/cmchis-card/{card_id}/file")
@router.get("/cmchis-card/{card_id}/download")
async def download_cmchis_card_file_authorized(
    card_id: str,
    inline: bool = Query(default=True),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    card_res = await db.execute(
        select(PatientInsuranceCard)
        .options(selectinload(PatientInsuranceCard.patient))
        .filter(PatientInsuranceCard.id == card_id)
    )
    card = card_res.scalars().first()
    if not card:
        raise HTTPException(status_code=404, detail="CMCHIS card not found")

    await ensure_insurance_card_access(db, card, current_user)
    full_path = _resolve_insurance_file_path(card)
    if not full_path:
        raise HTTPException(status_code=404, detail="Insurance card file missing on server")

    return FileResponse(
        full_path,
        media_type=card.mime_type,
        filename=card.original_filename or os.path.basename(full_path),
        content_disposition_type="inline" if inline else "attachment",
    )


@router.delete("/cmchis-card")
async def delete_my_cmchis_card(
    current_user: User = Depends(require_role(UserRole.PATIENT)),
    db: AsyncSession = Depends(get_db),
):
    pat_res = await db.execute(select(Patient).filter(Patient.user_id == current_user.id))
    patient = pat_res.scalars().first()
    if not patient:
        raise HTTPException(status_code=404, detail="CMCHIS card not found")

    card_res = await db.execute(
        select(PatientInsuranceCard).filter(PatientInsuranceCard.patient_id == patient.id)
    )
    card = card_res.scalars().first()
    if not card:
        raise HTTPException(status_code=404, detail="CMCHIS card not found")

    full_path = _resolve_insurance_file_path(card)
    if full_path and os.path.exists(full_path):
        try:
            os.remove(full_path)
        except OSError:
            pass

    deleted_id = card.id
    masked = card.card_number_masked
    await db.delete(card)
    db.add(
        AuditLog(
            user_id=current_user.id,
            action="CMCHIS_CARD_DELETED",
            entity_type="PatientInsuranceCard",
            entity_id=deleted_id,
            details=f"Deleted CMCHIS card ({masked})",
        )
    )
    await db.commit()
    return {"message": "CMCHIS card deleted"}
