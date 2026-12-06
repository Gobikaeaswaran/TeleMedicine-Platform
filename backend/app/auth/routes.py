from fastapi import APIRouter, Depends, HTTPException, status
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.database.session import get_db
from app.models.all_models import (
    User, Patient, Doctor, UserRole, DoctorVerificationStatus
)
from app.schemas.all_schemas import UserCreate, UserLogin, Token, UserResponse
from app.auth.security import get_password_hash, verify_password, create_access_token, get_current_user

router = APIRouter()

@router.post("/register", response_model=Token)
async def register(user_in: UserCreate, db: AsyncSession = Depends(get_db)):
    # Check if email exists
    result = await db.execute(select(User).filter(User.email == user_in.email))
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="User with this email already exists")

    # Check if phone exists
    result = await db.execute(select(User).filter(User.phone_number == user_in.phone_number))
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="User with this phone number already exists")

    new_user = User(
        email=user_in.email,
        phone_number=user_in.phone_number,
        hashed_password=get_password_hash(user_in.password),
        full_name=user_in.full_name,
        role=user_in.role,
        is_active=True,
        is_verified=user_in.role != UserRole.DOCTOR
    )
    db.add(new_user)
    await db.flush()

    # Automatically create profile record based on role
    if new_user.role == UserRole.PATIENT:
        patient_profile = Patient(
            user_id=new_user.id,
            date_of_birth=user_in.date_of_birth,
            height_cm=user_in.height_cm,
            weight_kg=user_in.weight_kg,
        )
        db.add(patient_profile)
    elif new_user.role == UserRole.DOCTOR:
        doctor_profile = Doctor(
            user_id=new_user.id,
            date_of_birth=user_in.date_of_birth,
            gender=user_in.gender,
            passed_out_year=user_in.passed_out_year,
            medical_license_number=f"PENDING-{new_user.id[:8].upper()}",
            license_council="Pending verification",
            qualifications=user_in.qualifications,
            years_of_experience=max(0, datetime.now().year - user_in.passed_out_year),
            consultation_fee=500.0,
            languages_spoken="English, Hindi",
            verification_status=DoctorVerificationStatus.PENDING,
        )
        db.add(doctor_profile)

    await db.commit()
    await db.refresh(new_user)

    token = create_access_token({"sub": new_user.id, "role": new_user.role.value})
    return {
        "access_token": token,
        "token_type": "bearer",
        "role": new_user.role,
        "user_id": new_user.id,
        "full_name": new_user.full_name,
        "email": new_user.email,
    }

@router.post("/login", response_model=Token)
async def login(credentials: UserLogin, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(User)
        .options(selectinload(User.doctor_profile))
        .filter(User.email == credentials.email)
    )
    user = result.scalars().first()
    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
    if user.role == UserRole.DOCTOR and user.doctor_profile:
        if user.doctor_profile.verification_status != DoctorVerificationStatus.VERIFIED:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your doctor application is awaiting administrator verification."
            )

    token = create_access_token({"sub": user.id, "role": user.role.value})
    return {
        "access_token": token,
        "token_type": "bearer",
        "role": user.role,
        "user_id": user.id,
        "full_name": user.full_name,
        "email": user.email,
    }

@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user
