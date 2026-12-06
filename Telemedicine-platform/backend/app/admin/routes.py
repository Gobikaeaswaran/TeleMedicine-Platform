from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List
from app.database.session import get_db
from app.models.all_models import (
    User, Doctor, Speciality, Appointment, Payment, AuditLog,
    UserRole, DoctorVerificationStatus
)
from app.schemas.all_schemas import (
    DoctorResponse, SpecialityCreate, SpecialityResponse
)
from app.auth.security import require_role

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
    total_revenue = sum(p.amount for p in payments if p.status == "captured")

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
