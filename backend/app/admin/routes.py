from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.database.session import get_db
from app.models.all_models import (
    User, Patient, Doctor, Speciality, Appointment, Payment, AuditLog, PatientInsuranceCard,
    UserRole, DoctorVerificationStatus, PaymentStatus, InsuranceVerificationStatus,
)
from app.schemas.all_schemas import (
    DoctorResponse, SpecialityCreate, SpecialityResponse,
    InsuranceCardResponse, InsuranceVerificationRequest,
)
from app.auth.security import require_role
from app.notifications.service import create_and_dispatch_notification
from app.patients.routes import serialize_insurance_card

router = APIRouter()

@router.get("/doctors/pending", response_model=List[DoctorResponse])
async def list_pending_doctors(
    current_user: User = Depends(require_role(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Doctor)
        .options(selectinload(Doctor.user), selectinload(Doctor.speciality))
        .filter(Doctor.verification_status == DoctorVerificationStatus.PENDING)
    )
    return result.scalars().all()

@router.patch("/doctors/{doctor_id}/verify")
async def verify_doctor(
    doctor_id: str,
    action: str, # "verify" or "reject"
    notes: str = "",
    current_user: User = Depends(require_role(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Doctor)
        .options(selectinload(Doctor.user))
        .filter(Doctor.id == doctor_id)
    )
    doctor = result.scalars().first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    if action == "verify":
        doctor.verification_status = DoctorVerificationStatus.VERIFIED
        doctor.user.is_verified = True
    elif action == "reject":
        doctor.verification_status = DoctorVerificationStatus.REJECTED
        doctor.user.is_verified = False
    else:
        raise HTTPException(status_code=400, detail="Invalid action")

    doctor.verification_notes = notes

    # Audit log
    audit = AuditLog(
        user_id=current_user.id,
        action=f"DOCTOR_{action.upper()}",
        entity_type="Doctor",
        entity_id=doctor.id,
        details=f"Status set to {doctor.verification_status}. Notes: {notes}"
    )
    db.add(audit)
    await create_and_dispatch_notification(
        db=db,
        user_id=doctor.user_id,
        notification_type="doctor.verification_updated",
        title=f"Doctor profile {doctor.verification_status.value}",
        body=(
            "Your medical credentials have been verified. You can now receive consultations."
            if doctor.verification_status == DoctorVerificationStatus.VERIFIED
            else f"Your doctor application status was updated to {doctor.verification_status.value}. {notes}".strip()
        ),
        action_url="/doctor/dashboard",
        metadata={"doctor_id": doctor.id, "status": doctor.verification_status.value},
    )
    await db.commit()
    return {"message": f"Doctor status updated to {doctor.verification_status}"}

@router.post("/specialities", response_model=SpecialityResponse)
async def create_speciality(
    spec_in: SpecialityCreate,
    current_user: User = Depends(require_role(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db)
):
    spec = Speciality(
        name=spec_in.name,
        code=spec_in.code.upper(),
        description=spec_in.description,
        icon_name=spec_in.icon_name
    )
    db.add(spec)
    await db.commit()
    await db.refresh(spec)
    return spec

@router.get("/analytics/overview")
async def get_admin_overview(
    current_user: User = Depends(require_role(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db)
):
    users_cnt = len((await db.execute(select(User))).scalars().all())
    doctors_cnt = len((await db.execute(select(Doctor))).scalars().all())
    apts = (await db.execute(select(Appointment))).scalars().all()
    payments = (await db.execute(select(Payment))).scalars().all()
    total_revenue = sum(p.amount for p in payments if p.status == PaymentStatus.CAPTURED)

    return {
        "total_users": users_cnt,
        "total_doctors": doctors_cnt,
        "total_appointments": len(apts),
        "total_revenue_inr": total_revenue,
        "active_appointments": len([a for a in apts if a.status in ("confirmed", "in_progress")])
    }

@router.get("/audit-logs")
async def get_audit_logs(
    current_user: User = Depends(require_role(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(100))
    return result.scalars().all()


@router.get("/cmchis-cards", response_model=List[InsuranceCardResponse])
async def list_cmchis_cards(
    status: Optional[InsuranceVerificationStatus] = Query(default=None),
    current_user: User = Depends(require_role(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    stmt = (
        select(PatientInsuranceCard)
        .options(selectinload(PatientInsuranceCard.patient).selectinload(Patient.user))
        .order_by(PatientInsuranceCard.updated_at.desc(), PatientInsuranceCard.created_at.desc())
    )
    if status is not None:
        stmt = stmt.filter(PatientInsuranceCard.verification_status == status)
    res = await db.execute(stmt)
    return [serialize_insurance_card(card) for card in res.scalars().all()]


@router.patch("/cmchis-cards/{card_id}/verify", response_model=InsuranceCardResponse)
async def verify_or_reject_cmchis_card(
    card_id: str,
    verify_in: InsuranceVerificationRequest,
    current_user: User = Depends(require_role(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(PatientInsuranceCard)
        .options(selectinload(PatientInsuranceCard.patient).selectinload(Patient.user))
        .filter(PatientInsuranceCard.id == card_id)
    )
    card = res.scalars().first()
    if not card:
        raise HTTPException(status_code=404, detail="CMCHIS card not found")

    now = datetime.utcnow()
    reason = (verify_in.rejection_reason or "").strip() or None
    if verify_in.action == "reject":
        if not reason:
            raise HTTPException(status_code=400, detail="A rejection reason is required when rejecting a CMCHIS card.")
        card.verification_status = InsuranceVerificationStatus.REJECTED
        card.rejection_reason = reason
    else:
        card.verification_status = InsuranceVerificationStatus.VERIFIED
        card.rejection_reason = None

    card.verified_by_user_id = current_user.id
    card.verified_at = now
    card.updated_at = now
    card.verification_history = list(card.verification_history or []) + [
        {
            "status": card.verification_status.value,
            "action": verify_in.action,
            "reason": reason,
            "timestamp": now.isoformat(),
            "actor_id": current_user.id,
            "actor_role": UserRole.ADMIN.value,
        }
    ]

    db.add(
        AuditLog(
            user_id=current_user.id,
            action=f"CMCHIS_CARD_{card.verification_status.value.upper()}",
            entity_type="PatientInsuranceCard",
            entity_id=card.id,
            details=(
                f"CMCHIS card ({card.card_number_masked}) marked {card.verification_status.value}"
                + (f". Reason: {reason}" if reason else "")
            ),
        )
    )

    if card.patient and card.patient.user_id:
        await create_and_dispatch_notification(
            db=db,
            user_id=card.patient.user_id,
            notification_type=f"cmchis.{card.verification_status.value}",
            title=(
                "CMCHIS Health Insurance Card Verified"
                if card.verification_status == InsuranceVerificationStatus.VERIFIED
                else "CMCHIS Health Insurance Card Rejected"
            ),
            body=(
                f"Your CMCHIS card ({card.card_number_masked}) has been verified and is active for consultations."
                if card.verification_status == InsuranceVerificationStatus.VERIFIED
                else f"Your CMCHIS card ({card.card_number_masked}) was rejected: {reason}. Please upload a clear card image."
            ),
            action_url="/patient/profile",
            metadata={"card_id": card.id, "verification_status": card.verification_status.value},
            channels=("in_app",),
        )

    await db.commit()
    await db.refresh(card)
    return serialize_insurance_card(card)
