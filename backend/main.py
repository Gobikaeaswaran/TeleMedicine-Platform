import asyncio
from contextlib import asynccontextmanager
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
from app.notifications.routes import router as notifications_router
from app.automation.service import automation_scheduler_loop


@asynccontextmanager
async def lifespan(_app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await migrate_doctor_registration_columns(engine)

    from app.database.seed import seed_data
    try:
        await seed_data()
    except Exception as e:
        print(f"Seed notice: {e}")

    stop_event = asyncio.Event()
    scheduler_task = None
    if settings.ENABLE_BACKGROUND_SCHEDULER:
        scheduler_task = asyncio.create_task(automation_scheduler_loop(stop_event))

    try:
        yield
    finally:
        stop_event.set()
        if scheduler_task:
            scheduler_task.cancel()
            try:
                await scheduler_task
            except asyncio.CancelledError:
                pass


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Full-featured Telemedicine Platform REST API with WebRTC, Prescriptions, AI Agent, Automation Notifications & Razorpay",
    lifespan=lifespan,
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static file serving ONLY for non-report generated assets; medical reports are stored privately and require auth
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
prescriptions_dir = os.path.join(settings.UPLOAD_DIR, "prescriptions")
os.makedirs(prescriptions_dir, exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "private_records"), exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "private_insurance"), exist_ok=True)
app.mount("/static-files/prescriptions", StaticFiles(directory=prescriptions_dir), name="static-prescriptions")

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
app.include_router(ai_router, prefix=f"{settings.API_V1_STR}/ai", tags=["AI Agent & Intake"])
app.include_router(notifications_router, prefix=f"{settings.API_V1_STR}/notifications", tags=["Notifications & Automation"])
