from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.config import settings
from app.database.session import engine, Base
from app.database.migrations import migrate_doctor_registration_columns
from app.auth.routes import router as auth_router
from app.patients.routes import router as patients_router
from app.doctors.routes import router as doctors_router
from app.appointments.routes import router as appointments_router
from app.consultations.routes import router as consultations_router
from app.prescriptions.routes import router as prescriptions_router
from app.payments.routes import router as payments_router
from app.admin.routes import router as admin_router
from app.ai.routes import router as ai_router

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Full-featured Telemedicine Platform REST API with WebRTC, Prescriptions, AI Intake & Razorpay"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static file serving for generated prescriptions and reports
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/static-files", StaticFiles(directory=settings.UPLOAD_DIR), name="static-files")

@app.on_event("startup")
async def startup_event():
    # Automatically ensure schema tables exist
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await migrate_doctor_registration_columns(engine)
    
    # Auto-seed initial data if not present
    from app.database.seed import seed_data
    try:
        await seed_data()
    except Exception as e:
        print(f"Seed notice: {e}")

@app.get("/")
async def root():
    return {
        "platform": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "online",
        "docs_url": "/docs"
    }

# Register all modular routers
app.include_router(auth_router, prefix=f"{settings.API_V1_STR}/auth", tags=["Authentication"])
app.include_router(patients_router, prefix=f"{settings.API_V1_STR}/patients", tags=["Patients"])
app.include_router(doctors_router, prefix=f"{settings.API_V1_STR}/doctors", tags=["Doctors & Schedules"])
app.include_router(appointments_router, prefix=f"{settings.API_V1_STR}/appointments", tags=["Appointments"])
app.include_router(consultations_router, prefix=f"{settings.API_V1_STR}/consultations", tags=["Consultations & WebRTC"])
app.include_router(prescriptions_router, prefix=f"{settings.API_V1_STR}/prescriptions", tags=["Prescriptions"])
app.include_router(payments_router, prefix=f"{settings.API_V1_STR}/payments", tags=["Payments & Razorpay"])
app.include_router(admin_router, prefix=f"{settings.API_V1_STR}/admin", tags=["Admin & KYC"])
app.include_router(ai_router, prefix=f"{settings.API_V1_STR}/ai", tags=["AI Intake & Translation"])
