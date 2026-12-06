import re
from pydantic import BaseModel, EmailStr, Field, model_validator
from typing import Optional, List, Any, Dict, Literal
from datetime import date, datetime
from app.models.all_models import (
    UserRole, Gender, DoctorVerificationStatus, AppointmentStatus, PaymentStatus,
    ConsultationMode, NotificationChannel, NotificationStatus, InsuranceVerificationStatus
)

PHONE_NORMALIZE_RE = re.compile(r"[\s\-().]+")
VALID_PHONE_RE = re.compile(r"^\+?\d{10,15}$")


def normalize_phone_number(raw: Optional[str]) -> Optional[str]:
    if not raw or not isinstance(raw, str):
        return None
    cleaned = PHONE_NORMALIZE_RE.sub("", raw.strip())
    if VALID_PHONE_RE.match(cleaned):
        return cleaned
    return None

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str
    role: UserRole
    user_id: str
    full_name: str
    email: Optional[str] = None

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
        normalized_phone = normalize_phone_number(self.phone_number)
        if not normalized_phone:
            raise ValueError("Please provide a valid phone number (10 to 15 digits, optional leading +)")
        self.phone_number = normalized_phone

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


class ParticipantUserResponse(BaseModel):
    """Privacy-safe user summary that never exposes another party's email or phone number."""
    id: str
    full_name: str
    role: UserRole
    is_active: bool
    is_verified: bool
    created_at: datetime

    class Config:
        from_attributes = True

# Patient Schemas
class PatientProfileUpdate(BaseModel):
    date_of_birth: Optional[date] = None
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
    date_of_birth: Optional[date] = None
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


class PatientPublicResponse(BaseModel):
    id: str
    user_id: str
    user: Optional[ParticipantUserResponse] = None
    date_of_birth: Optional[date] = None
    gender: Optional[Gender] = None
    blood_group: Optional[str] = None

    class Config:
        from_attributes = True


class MedicalRecordUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    record_type: Optional[str] = Field(default=None, min_length=1, max_length=50)
    hospital_name: Optional[str] = Field(default=None, max_length=200)
    doctor_name: Optional[str] = Field(default=None, max_length=150)
    report_date: Optional[str] = Field(default=None, max_length=20)
    notes: Optional[str] = None
    description: Optional[str] = None


class MedicalRecordResponse(BaseModel):
    id: str
    patient_id: str
    title: str
    record_type: str
    hospital_name: Optional[str] = None
    doctor_name: Optional[str] = None
    report_date: Optional[str] = None
    notes: Optional[str] = None
    file_path: str
    original_filename: Optional[str] = None
    file_size_bytes: int
    mime_type: str
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# CMCHIS Health Insurance Card Schemas
class InsuranceCardResponse(BaseModel):
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    scheme_name: str
    cardholder_name: str
    card_number_masked: str
    family_card_number_masked: Optional[str] = None
    expiry_date: Optional[str] = None
    original_filename: Optional[str] = None
    file_size_bytes: int
    mime_type: str
    verification_status: InsuranceVerificationStatus
    rejection_reason: Optional[str] = None
    verified_at: Optional[datetime] = None
    verification_history: List[Dict[str, Any]] = Field(default_factory=list)
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class InsuranceVerificationRequest(BaseModel):
    action: Literal["verify", "reject"]
    rejection_reason: Optional[str] = Field(default=None, max_length=500)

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


class DoctorPublicResponse(BaseModel):
    id: str
    user_id: str
    user: Optional[ParticipantUserResponse] = None
    speciality: Optional[SpecialityResponse] = None
    passed_out_year: Optional[int] = None
    medical_license_number: str
    license_council: str
    qualifications: str
    years_of_experience: int
    consultation_fee: float
    bio: Optional[str] = None
    verification_status: DoctorVerificationStatus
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


class AppointmentRescheduleRequest(BaseModel):
    appointment_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    start_time: str = Field(..., pattern=r"^\d{2}:\d{2}$")
    end_time: str = Field(..., pattern=r"^\d{2}:\d{2}$")
    consultation_mode: Optional[ConsultationMode] = None
    reason: Optional[str] = Field(default=None, max_length=300)


class AppointmentResponse(BaseModel):
    id: str
    patient_id: str
    doctor_id: str
    doctor: Optional[DoctorPublicResponse] = None
    patient: Optional[PatientPublicResponse] = None
    appointment_date: str
    start_time: str
    end_time: str
    status: AppointmentStatus
    consultation_mode: ConsultationMode
    patient_notes: Optional[str] = None
    ai_intake_summary: Optional[str] = None
    reschedule_count: int = 0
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


class AIChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=2000)


class AIChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    conversation_id: Optional[str] = None
    history: List[AIChatMessage] = Field(default_factory=list)
    preferred_language: Optional[str] = "English"
    patient_context: Optional[Dict[str, Any]] = None


class AIChatResponse(BaseModel):
    conversation_id: Optional[str] = None
    reply: str
    has_red_flags: bool = False
    emergency_warning: Optional[str] = None
    recommended_speciality_code: Optional[str] = None
    recommended_speciality_name: Optional[str] = None
    recommended_doctors: List[dict] = Field(default_factory=list)
    booking_proposal: Optional[dict] = None
    tool_results: List[dict] = Field(default_factory=list)
    suggested_actions: List[str] = Field(default_factory=list)
    disclaimer: str


class AIMessageRecord(BaseModel):
    id: str
    sender: str
    content: str
    tool_calls_json: Optional[Any] = None
    has_red_flags: bool = False
    recommended_speciality_code: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class AIConversationSummary(BaseModel):
    id: str
    role_context: str
    title: str
    status: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class AIConversationDetail(AIConversationSummary):
    messages: List[AIMessageRecord] = Field(default_factory=list)


# Notification Schemas
class NotificationResponse(BaseModel):
    id: str
    user_id: str
    recipient_role: Optional[str] = None
    appointment_id: Optional[str] = None
    notification_type: str
    reminder_stage: Optional[str] = None
    channel: NotificationChannel
    title: str
    body: str
    action_url: Optional[str] = None
    metadata_json: Optional[Any] = None
    status: NotificationStatus
    provider_name: Optional[str] = None
    provider_message_id: Optional[str] = None
    attempt_count: int = 0
    next_retry_at: Optional[datetime] = None
    error_message: Optional[str] = None
    sent_at: Optional[datetime] = None
    failed_at: Optional[datetime] = None
    read_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class NotificationPreferenceUpdate(BaseModel):
    in_app_enabled: Optional[bool] = None
    email_enabled: Optional[bool] = None
    sms_enabled: Optional[bool] = None
    whatsapp_enabled: Optional[bool] = None
    reminder_lead_minutes: Optional[int] = Field(default=None, ge=5, le=1440)


class NotificationPreferenceResponse(BaseModel):
    id: str
    user_id: str
    in_app_enabled: bool
    email_enabled: bool
    sms_enabled: bool
    whatsapp_enabled: bool
    reminder_lead_minutes: int
    updated_at: datetime

    class Config:
        from_attributes = True
