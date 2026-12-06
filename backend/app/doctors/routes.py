from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List, Optional
from datetime import datetime, timedelta
from app.database.session import get_db
from app.models.all_models import (
    User, Doctor, Speciality, DoctorAvailability, Appointment, MedicalRecord,
    Patient, PatientInsuranceCard, UserRole, DoctorVerificationStatus
)
from app.schemas.all_schemas import (
    DoctorResponse, DoctorPublicResponse, DoctorProfileUpdate, SpecialityResponse,
    AvailabilityCreate, AvailabilityResponse, MedicalRecordResponse, InsuranceCardResponse
)
from app.auth.security import get_current_user, require_role, ensure_doctor_assigned_to_patient
from app.patients.routes import serialize_insurance_card

router = APIRouter()

@router.get("/specialities", response_model=List[SpecialityResponse])
async def list_specialities(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Speciality).filter(Speciality.is_active == True))
    return result.scalars().all()

@router.get("/search", response_model=List[DoctorPublicResponse])
async def search_doctors(
    speciality_id: Optional[str] = None,
    language: Optional[str] = None,
    query: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(Doctor)
        .join(Doctor.user)
        .options(selectinload(Doctor.user), selectinload(Doctor.speciality))
        .filter(Doctor.verification_status == DoctorVerificationStatus.VERIFIED)
    )

    if speciality_id:
        stmt = stmt.filter(Doctor.speciality_id == speciality_id)
    if language:
        stmt = stmt.filter(Doctor.languages_spoken.ilike(f"%{language}%"))
    if query:
        stmt = stmt.filter(User.full_name.ilike(f"%{query}%"))

    result = await db.execute(stmt)
    return result.scalars().all()

@router.get("/profile/{doctor_id}", response_model=DoctorPublicResponse)
async def get_doctor_by_id(doctor_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Doctor)
        .options(selectinload(Doctor.user), selectinload(Doctor.speciality))
        .filter(Doctor.id == doctor_id)
    )
    doctor = result.scalars().first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return doctor

@router.get("/my-profile", response_model=DoctorResponse)
async def get_my_doctor_profile(
    current_user: User = Depends(require_role(UserRole.DOCTOR)),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Doctor)
        .options(selectinload(Doctor.user), selectinload(Doctor.speciality))
        .filter(Doctor.user_id == current_user.id)
    )
    doctor = result.scalars().first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor profile not found")
    return doctor

@router.put("/my-profile", response_model=DoctorResponse)
async def update_my_doctor_profile(
    update_data: DoctorProfileUpdate,
    current_user: User = Depends(require_role(UserRole.DOCTOR)),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Doctor)
        .options(selectinload(Doctor.user), selectinload(Doctor.speciality))
        .filter(Doctor.user_id == current_user.id)
    )
    doctor = result.scalars().first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor profile not found")

    for key, value in update_data.dict(exclude_unset=True).items():
        setattr(doctor, key, value)

    await db.commit()
    await db.refresh(doctor)
    return doctor

@router.post("/availabilities", response_model=AvailabilityResponse)
async def set_doctor_availability(
    avail_in: AvailabilityCreate,
    current_user: User = Depends(require_role(UserRole.DOCTOR)),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Doctor).filter(Doctor.user_id == current_user.id))
    doctor = result.scalars().first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor profile not found")

    new_avail = DoctorAvailability(
        doctor_id=doctor.id,
        day_of_week=avail_in.day_of_week,
        start_time=avail_in.start_time,
        end_time=avail_in.end_time,
        slot_duration_minutes=avail_in.slot_duration_minutes,
        is_active=True
    )
    db.add(new_avail)
    await db.commit()
    await db.refresh(new_avail)
    return new_avail

@router.get("/{doctor_id}/slots")
async def get_doctor_available_slots(
    doctor_id: str,
    date: str = Query(..., regex=r"^\d{4}-\d{2}-\d{2}$"),
    db: AsyncSession = Depends(get_db)
):
    """
    Calculates 30-min available slots for a given date, subtracting existing booked slots.
    """
    date_obj = datetime.strptime(date, "%Y-%m-%d").date()
    day_of_week = date_obj.weekday() # 0 = Monday, 6 = Sunday

    # Fetch doctor availability for this day
    result = await db.execute(
        select(DoctorAvailability)
        .filter(DoctorAvailability.doctor_id == doctor_id, DoctorAvailability.day_of_week == day_of_week)
    )
    availabilities = result.scalars().all()

    # Fetch already booked appointments on this date
    booked_res = await db.execute(
        select(Appointment)
        .filter(
            Appointment.doctor_id == doctor_id,
            Appointment.appointment_date == date,
            Appointment.status.notin_(["cancelled"])
        )
    )
    booked_slots = set((b.start_time, b.end_time) for b in booked_res.scalars().all())

    # Generate slot intervals
    available_slots = []
    
    # If no specific availability configured, provide standard clinic defaults (09:00 to 17:00)
    ranges = availabilities if availabilities else [
        DoctorAvailability(doctor_id=doctor_id, day_of_week=day_of_week, start_time="09:00", end_time="17:00", slot_duration_minutes=30)
    ]

    for avail in ranges:
        start_dt = datetime.strptime(avail.start_time, "%H:%M")
        end_dt = datetime.strptime(avail.end_time, "%H:%M")
        step = timedelta(minutes=avail.slot_duration_minutes)

        curr = start_dt
        while curr + step <= end_dt:
            s_str = curr.strftime("%H:%M")
            e_str = (curr + step).strftime("%H:%M")
            is_booked = (s_str, e_str) in booked_slots
            available_slots.append({
                "start_time": s_str,
                "end_time": e_str,
                "is_available": not is_booked
            })
            curr += step

    return {"doctor_id": doctor_id, "date": date, "slots": available_slots}


@router.get("/patients/{patient_id}/reports", response_model=List[MedicalRecordResponse])
async def get_assigned_patient_medical_reports(
    patient_id: str,
    current_user: User = Depends(require_role(UserRole.DOCTOR)),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role == UserRole.DOCTOR:
        await ensure_doctor_assigned_to_patient(db, current_user.id, patient_id)

    records_res = await db.execute(
        select(MedicalRecord)
        .filter(MedicalRecord.patient_id == patient_id)
        .order_by(MedicalRecord.report_date.desc(), MedicalRecord.created_at.desc())
    )
    return records_res.scalars().all()


@router.get("/patients/{patient_id}/cmchis-card", response_model=Optional[InsuranceCardResponse])
async def get_assigned_patient_cmchis_card(
    patient_id: str,
    current_user: User = Depends(require_role(UserRole.DOCTOR)),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role == UserRole.DOCTOR:
        await ensure_doctor_assigned_to_patient(db, current_user.id, patient_id)

    card_res = await db.execute(
        select(PatientInsuranceCard)
        .options(selectinload(PatientInsuranceCard.patient).selectinload(Patient.user))
        .filter(PatientInsuranceCard.patient_id == patient_id)
    )
    card = card_res.scalars().first()
    return serialize_insurance_card(card) if card else None
