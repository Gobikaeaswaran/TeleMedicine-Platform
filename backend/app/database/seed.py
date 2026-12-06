import asyncio
from app.database.session import AsyncSessionLocal, engine, Base
from app.models.all_models import (
    User, Doctor, Patient, Speciality, DoctorAvailability,
    UserRole, DoctorVerificationStatus
)
from app.auth.security import get_password_hash

async def seed_data():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as db:
        # Check if already seeded
        from sqlalchemy.future import select
        res = await db.execute(select(User).filter(User.email == "admin@telemed.com"))
        if res.scalars().first():
            print("Database already contains seed data.")
            return

        print("Seeding initial medical specialties...")
        specs = [
            Speciality(name="General Medicine", code="GENMED", description="Primary care, seasonal infections, fever, lifestyle diseases", icon_name="Stethoscope"),
            Speciality(name="Dermatology", code="DERMA", description="Skin, hair, nails, acne, eczema and rashes", icon_name="Sparkles"),
            Speciality(name="Cardiology", code="CARDIO", description="Heart health, hypertension, chest discomfort review", icon_name="HeartPulse"),
            Speciality(name="Pediatrics", code="PEDIA", description="Child health, vaccination guidance, growth check", icon_name="Baby"),
            Speciality(name="Orthopedics", code="ORTHO", description="Bones, joints, arthritis, back and spine pain", icon_name="Bone"),
            Speciality(name="Psychiatry & Therapy", code="PSYCH", description="Mental health, stress, anxiety, depression", icon_name="Brain")
        ]
        db.add_all(specs)
        await db.flush()

        print("Seeding demo users...")
        # 1. Admin
        admin_user = User(
            email="admin@telemed.com",
            phone_number="+919876543210",
            hashed_password=get_password_hash("Admin@123"),
            full_name="Platform Medical Administrator",
            role=UserRole.ADMIN,
            is_active=True,
            is_verified=True
        )
        db.add(admin_user)

        # 2. Doctor 1 (General Medicine)
        doc1_user = User(
            email="dr.sharma@telemed.com",
            phone_number="+919876543211",
            hashed_password=get_password_hash("Doctor@123"),
            full_name="Dr. Rajesh Sharma",
            role=UserRole.DOCTOR,
            is_active=True,
            is_verified=True
        )
        db.add(doc1_user)
        await db.flush()

        doc1_profile = Doctor(
            user_id=doc1_user.id,
            speciality_id=specs[0].id, # General Medicine
            medical_license_number="DMC-24819",
            license_council="Delhi Medical Council",
            qualifications="MBBS, MD (Internal Medicine - AIIMS New Delhi)",
            years_of_experience=14,
            consultation_fee=499.0,
            bio="Senior Consultant Physician specializing in chronic care, hypertension, diabetes and preventive medicine.",
            verification_status=DoctorVerificationStatus.VERIFIED,
            rating=4.95,
            languages_spoken="English, Hindi, Punjabi"
        )
        db.add(doc1_profile)

        # 3. Doctor 2 (Dermatology)
        doc2_user = User(
            email="dr.ananya@telemed.com",
            phone_number="+919876543212",
            hashed_password=get_password_hash("Doctor@123"),
            full_name="Dr. Ananya Iyer",
            role=UserRole.DOCTOR,
            is_active=True,
            is_verified=True
        )
        db.add(doc2_user)
        await db.flush()

        doc2_profile = Doctor(
            user_id=doc2_user.id,
            speciality_id=specs[1].id, # Dermatology
            medical_license_number="TMC-78902",
            license_council="Tamil Nadu Medical Council",
            qualifications="MBBS, DVD, MD (Dermatology)",
            years_of_experience=10,
            consultation_fee=699.0,
            bio="Cosmetologist and Dermatologist with extensive experience in pediatric dermatology, acne, and allergy care.",
            verification_status=DoctorVerificationStatus.VERIFIED,
            rating=4.88,
            languages_spoken="English, Tamil, Hindi"
        )
        db.add(doc2_profile)

        # 4. Patient User
        patient_user = User(
            email="patient@telemed.com",
            phone_number="+919876543215",
            hashed_password=get_password_hash("Patient@123"),
            full_name="Rohan Verma",
            role=UserRole.PATIENT,
            is_active=True,
            is_verified=True
        )
        db.add(patient_user)
        await db.flush()

        pat_profile = Patient(
            user_id=patient_user.id,
            date_of_birth=None,
            gender=None,
            blood_group="B+",
            allergies="Penicillin",
            chronic_conditions="Mild Asthma"
        )
        db.add(pat_profile)

        await db.commit()
        print("Database successfully initialized and seeded with demo credentials.")

if __name__ == "__main__":
    asyncio.run(seed_data())
