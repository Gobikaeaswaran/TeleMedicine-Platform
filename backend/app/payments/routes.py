import uuid
import hmac
import hashlib
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.config import settings
from app.database.session import get_db
from app.models.all_models import (
    User, Appointment, Payment, Doctor, Patient,
    AppointmentStatus, PaymentStatus
)
from app.schemas.all_schemas import (
    PaymentOrderCreate, PaymentOrderResponse,
    PaymentVerifyRequest, AppointmentResponse
)
from app.auth.security import get_current_user
from app.automation.service import cancel_jobs_for_entity, schedule_appointment_reminders
from app.notifications.service import dispatch_appointment_notifications

router = APIRouter()

@router.post("/create-order", response_model=PaymentOrderResponse)
async def create_payment_order(
    order_in: PaymentOrderCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Appointment)
        .options(selectinload(Appointment.doctor))
        .filter(Appointment.id == order_in.appointment_id)
    )
    appointment = result.scalars().first()
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")

    amount = appointment.doctor.consultation_fee
    order_id = f"order_{uuid.uuid4().hex[:14]}"

    # Record payment transaction record
    payment_rec = Payment(
        appointment_id=appointment.id,
        amount=amount,
        currency="INR",
        payment_gateway="razorpay",
        gateway_order_id=order_id,
        status=PaymentStatus.CREATED
    )
    db.add(payment_rec)
    await db.commit()

    return PaymentOrderResponse(
        order_id=order_id,
        amount=amount,
        currency="INR",
        key_id=settings.RAZORPAY_KEY_ID,
        appointment_id=appointment.id
    )

@router.post("/verify", response_model=AppointmentResponse)
async def verify_payment(
    verify_in: PaymentVerifyRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Locate payment
    result = await db.execute(
        select(Payment)
        .filter(Payment.gateway_order_id == verify_in.razorpay_order_id)
    )
    payment = result.scalars().first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment order not found")

    # In mock mode or real Razorpay HMAC check
    if not settings.ENABLE_MOCK_PAYMENT:
        generated_signature = hmac.new(
            settings.RAZORPAY_KEY_SECRET.encode(),
            f"{verify_in.razorpay_order_id}|{verify_in.razorpay_payment_id}".encode(),
            hashlib.sha256
        ).hexdigest()

        if generated_signature != verify_in.razorpay_signature:
            payment.status = PaymentStatus.FAILED
            await db.commit()
            raise HTTPException(status_code=400, detail="Invalid payment signature")

    payment.gateway_payment_id = verify_in.razorpay_payment_id
    payment.gateway_signature = verify_in.razorpay_signature
    payment.status = PaymentStatus.CAPTURED

    # Update appointment status to CONFIRMED
    apt_res = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.doctor).selectinload(Doctor.user),
            selectinload(Appointment.doctor).selectinload(Doctor.speciality),
            selectinload(Appointment.patient).selectinload(Patient.user)
        )
        .filter(Appointment.id == payment.appointment_id)
    )
    appointment = apt_res.scalars().first()
    appointment.status = AppointmentStatus.CONFIRMED

    await cancel_jobs_for_entity(db, "Appointment", appointment.id, job_types=["slot_expiry"])
    await schedule_appointment_reminders(db, appointment)
    await dispatch_appointment_notifications(
        db=db,
        appointment=appointment,
        stage="booking_confirmation",
        reschedule_version=getattr(appointment, "reschedule_count", 0),
        channels=("in_app", "email", "sms"),
    )

    await db.commit()
    return appointment
