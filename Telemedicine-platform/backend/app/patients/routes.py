from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.database.session import get_db
from app.models.all_models import User, Patient, UserRole
from app.schemas.all_schemas import PatientResponse, PatientProfileUpdate
from app.auth.security import get_current_user, require_role

router = APIRouter()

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

    for key, value in profile_data.dict(exclude_unset=True).items():
        setattr(patient, key, value)

    await db.commit()
    await db.refresh(patient)
    return patient
