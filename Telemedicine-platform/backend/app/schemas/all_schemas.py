from pydantic import BaseModel, EmailStr, Field, model_validator
from typing import Optional, List, Any
from datetime import date, datetime
from app.models.all_models import (
    UserRole, Gender, DoctorVerificationStatus, AppointmentStatus, PaymentStatus, ConsultationMode
)

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str
    role: UserRole
    user_id: str
    full_name: str

class TokenPayload(BaseModel):
    sub: Optional[str] = None
    role: Optional[str] = None

# User Schemas
class UserCreate(BaseModel):
    email: EmailStr
    phone_number: str
    password: str = Field(..., min_length=6)
    full_name: str
    role: UserRole = UserRole.PATIENT
    date_of_birth: Optional[date] = None
    gender: Optional[Gender] = None
    qualifications: Optional[str] = Field(default=None, min_length=2, max_length=255)
    passed_out_year: Optional[int] = Field(default=None, ge=1950, le=2100)
    height_cm: Optional[float] = Field(default=None, gt=0, le=250)
    weight_kg: Optional[float] = Field(default=None, gt=0, le=500)

    @model_validator(mode="after")
    def validate_doctor_registration(self):
        if self.role == UserRole.PATIENT:
            patient_fields = {
                "date_of_birth": self.date_of_birth,
                "height_cm": self.height_cm,
                "weight_kg": self.weight_kg,
            }
            missing_patient_fields = [name for name, value in patient_fields.items() if value is None]
            if missing_patient_fields:
                raise ValueError(f"Patient registration requires: {', '.join(missing_patient_fields)}")
            if self.date_of_birth and self.date_of_birth >= date.today():
                raise ValueError("Date of birth must be in the past")

        if self.role == UserRole.DOCTOR:
            required_fields = {
                "date_of_birth": self.date_of_birth,
                "gender": self.gender,
                "qualifications": self.qualifications,
                "passed_out_year": self.passed_out_year,
            }
            missing_fields = [name for name, value in required_fields.items() if value is None]
            if missing_fields:
                raise ValueError(f"Doctor registration requires: {', '.join(missing_fields)}")
            if self.date_of_birth and self.date_of_birth >= date.today():
                raise ValueError("Doctor date of birth must be in the past")
            if self.passed_out_year and self.passed_out_year > date.today().year:
                raise ValueError("Passed-out year cannot be in the future")
            if self.qualifications and not self.qualifications.strip():
                raise ValueError("Study / Qualification is required")
        return self

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    phone_number: str
    full_name: str
    role: UserRole
    is_active: bool
    is_verified: bool
    created_at: datetime

    class Config:
        from_attributes = True

# Patient Schemas
class PatientProfileUpdate(BaseModel):
    date_of_birth: Optional[str] = None
    gender: Optional[Gender] = None
    height_cm: Optional[float] = Field(default=None, gt=0, le=250)
    weight_kg: Optional[float] = Field(default=None, gt=0, le=500)
    blood_group: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    allergies: Optional[str] = None
    chronic_conditions: Optional[str] = None

class PatientResponse(BaseModel):
    id: str
    user_id: str
    user: Optional[UserResponse] = None
    date_of_birth: Optional[str] = None
    gender: Optional[Gender] = None
    height_cm: Optional[float] = None
    weight_kg: Optional[float] = None
    blood_group: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    allergies: Optional[str] = None
    chronic_conditions: Optional[str] = None

    class Config:
        from_attributes = True

# Doctor & Speciality Schemas
class SpecialityCreate(BaseModel):
    name: str
    code: str
    description: Optional[str] = None
    icon_name: Optional[str] = "Stethoscope"

class SpecialityResponse(BaseModel):
    id: str
    name: str
    code: str
    description: Optional[str] = None
    icon_name: Optional[str] = None
    is_active: bool

    class Config:
        from_attributes = True

class DoctorProfileUpdate(BaseModel):
    speciality_id: Optional[str] = None
    medical_license_number: Optional[str] = None
    license_council: Optional[str] = None
    qualifications: Optional[str] = None
    years_of_experience: Optional[int] = None
    consultation_fee: Optional[float] = None
    bio: Optional[str] = None
    languages_spoken: Optional[str] = None

class DoctorResponse(BaseModel):
    id: str
    user_id: str
    user: Optional[UserResponse] = None
    speciality: Optional[SpecialityResponse] = None
    date_of_birth: Optional[date] = None
    gender: Optional[Gender] = None
    passed_out_year: Optional[int] = None
    medical_license_number: str
    license_council: str
    qualifications: str
    years_of_experience: int
    consultation_fee: float
    bio: Optional[str] = None
    verification_status: DoctorVerificationStatus
    verification_notes: Optional[str] = None
    rating: float
    languages_spoken: str

    class Config:
        from_attributes = True

class AvailabilityCreate(BaseModel):
    day_of_week: int
    start_time: str
    end_time: str
    slot_duration_minutes: int = 30

class AvailabilityResponse(BaseModel):
    id: str
    doctor_id: str
    day_of_week: int
    start_time: str
    end_time: str
    slot_duration_minutes: int
    is_active: bool

    class Config:
        from_attributes = True

# Slot Lock & Booking Schemas
class SlotLockRequest(BaseModel):
    doctor_id: str
    appointment_date: str # YYYY-MM-DD
    start_time: str       # HH:MM
    end_time: str         # HH:MM
    consultation_mode: ConsultationMode = ConsultationMode.VIDEO
    patient_notes: Optional[str] = None
    ai_intake_summary: Optional[str] = None

class AppointmentResponse(BaseModel):
    id: str
    patient_id: str
    doctor_id: str
    doctor: Optional[DoctorResponse] = None
    patient: Optional[PatientResponse] = None
    appointment_date: str
    start_time: str
    end_time: str
    status: AppointmentStatus
    consultation_mode: ConsultationMode
    patient_notes: Optional[str] = None
    ai_intake_summary: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# Payments
class PaymentOrderCreate(BaseModel):
    appointment_id: str

class PaymentOrderResponse(BaseModel):
    order_id: str
    amount: float
    currency: str
    key_id: str
    appointment_id: str

class PaymentVerifyRequest(BaseModel):
    appointment_id: str
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str

# Consultations & WebRTC
class ConsultationRoomResponse(BaseModel):
    consultation_id: str
    appointment_id: str
    room_id: str
    ice_servers: List[dict]
    doctor_name: str
    patient_name: str

class ClinicalNoteUpdate(BaseModel):
    doctor_clinical_notes: str

# Prescription Schemas
class MedicationItem(BaseModel):
    drug_name: str
    strength: str
    dosage: str # e.g. "1-0-1"
    duration: str # e.g. "5 days"
    instructions: Optional[str] = "After food"

class PrescriptionCreate(BaseModel):
    consultation_id: Optional[str] = None
    appointment_id: str
    diagnosis: str
    medications: List[MedicationItem]
    advice_and_diet: Optional[str] = None
    follow_up_date: Optional[str] = None

class PrescriptionResponse(BaseModel):
    id: str
    doctor_id: str
    patient_id: str
    diagnosis: str
    medications: List[Any]
    advice_and_diet: Optional[str] = None
    follow_up_date: Optional[str] = None
    pdf_url: Optional[str] = None
    created_at: datetime
    doctor: Optional[DoctorResponse] = None

    class Config:
        from_attributes = True

# AI Pre-intake Schemas
class AIIntakeRequest(BaseModel):
    chief_complaint: str
    duration: str
    symptoms_description: str
    existing_conditions: Optional[str] = None
    preferred_language: Optional[str] = "English"

class AIIntakeResponse(BaseModel):
    has_red_flags: bool
    emergency_warning: Optional[str] = None
    recommended_speciality_code: str
    clinical_summary_for_doctor: str
    patient_friendly_summary: str
