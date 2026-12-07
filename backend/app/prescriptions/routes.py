import os
import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List
from app.config import settings
from app.database.session import get_db
from app.models.all_models import (
    User, Appointment, Consultation, Doctor, Patient, Prescription,
    UserRole
)
from app.schemas.all_schemas import PrescriptionCreate, PrescriptionResponse
from app.auth.security import get_current_user, require_role
from app.automation.service import schedule_job
from app.notifications.service import create_and_dispatch_notification

router = APIRouter()

def generate_prescription_pdf(
    rx_id: str,
    doctor_name: str,
    doctor_council: str,
    doctor_reg: str,
    doctor_degree: str,
    patient_name: str,
    patient_age: str,
    patient_gender: str,
    diagnosis: str,
    meds: list,
    advice: str,
    follow_up: str,
    created_at: str
) -> str:
    """Generates an official prescription PDF file."""
    output_filename = f"rx_{rx_id}.pdf"
    filepath = os.path.join(settings.UPLOAD_DIR, "prescriptions", output_filename)

    try:
        from reportlab.lib.pagesizes import letter
        from reportlab.lib import colors
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

        doc = SimpleDocTemplate(filepath, pagesize=letter, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
        elements = []
        styles = getSampleStyleSheet()

        title_style = ParagraphStyle(
            'DocTitle',
            parent=styles['Heading1'],
            fontSize=18,
            textColor=colors.HexColor('#0284c7'),
            alignment=1, # Center
            spaceAfter=4
        )
        sub_style = ParagraphStyle(
            'SubTitle',
            parent=styles['Normal'],
            fontSize=10,
            textColor=colors.HexColor('#475569'),
            alignment=1,
            spaceAfter=12
        )

        elements.append(Paragraph("<b>TELEMEDICINE CLINICAL PRESCRIPTION</b>", title_style))
        elements.append(Paragraph("Compliant with Indian Telemedicine Practice Guidelines 2020", sub_style))
        elements.append(Spacer(1, 10))

        # Doctor details & Patient Details in a 2-column table
        doc_info = f"<b>Dr. {doctor_name}</b><br/>{doctor_degree}<br/>Reg No: {doctor_reg}<br/>Council: {doctor_council}"
        pat_info = f"<b>Patient:</b> {patient_name}<br/><b>Date:</b> {created_at[:10]}<br/><b>Follow-up:</b> {follow_up or 'As needed'}"

        meta_table = Table([[Paragraph(doc_info, styles['Normal']), Paragraph(pat_info, styles['Normal'])]], colWidths=[270, 270])
        meta_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f8fafc')),
            ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#cbd5e1')),
            ('PADDING', (0,0), (-1,-1), 8),
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ]))
        elements.append(meta_table)
        elements.append(Spacer(1, 15))

        # Diagnosis
        elements.append(Paragraph(f"<b>Diagnosis:</b> {diagnosis}", styles['Normal']))
        elements.append(Spacer(1, 10))

        # Rx Medications Table
        elements.append(Paragraph("<b>Rx (Prescribed Medications)</b>", styles['Heading3']))
        table_data = [["Medicine Name", "Strength", "Dosage", "Duration", "Instructions"]]
        for m in meds:
            table_data.append([
                m.get("drug_name", ""),
                m.get("strength", ""),
                m.get("dosage", ""),
                m.get("duration", ""),
                m.get("instructions", "")
            ])

        rx_table = Table(table_data, colWidths=[140, 70, 80, 80, 170])
        rx_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#e0f2fe')),
            ('TEXTCOLOR', (0,0), (-1,0), colors.HexColor('#0369a1')),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94a3b8')),
            ('PADDING', (0,0), (-1,-1), 6),
            ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
        ]))
        elements.append(rx_table)
        elements.append(Spacer(1, 15))

        # Advice & Diet
        if advice:
            elements.append(Paragraph("<b>Advice & Instructions:</b>", styles['Heading4']))
            elements.append(Paragraph(advice, styles['Normal']))
            elements.append(Spacer(1, 15))

        # Sign-off footer
        footer_text = f"<br/><br/><b>Digitally Signed by:</b> Dr. {doctor_name}<br/>(Reg No: {doctor_reg})"
        elements.append(Paragraph(footer_text, styles['Normal']))

        doc.build(elements)
    except Exception as e:
        # Fallback to plain text prescription if reportlab is not present
        with open(filepath, "w") as f:
            f.write(f"PRESCRIPTION\nDr. {doctor_name} ({doctor_reg})\nPatient: {patient_name}\nDiagnosis: {diagnosis}\n")

    return f"/api/v1/prescriptions/{rx_id}/download"

@router.post("/create", response_model=PrescriptionResponse)
async def create_prescription(
    rx_in: PrescriptionCreate,
    current_user: User = Depends(require_role(UserRole.DOCTOR)),
    db: AsyncSession = Depends(get_db)
):
    # Fetch appointment
    result = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.doctor).selectinload(Doctor.user),
            selectinload(Appointment.patient).selectinload(Patient.user),
            selectinload(Appointment.consultation)
        )
        .filter(Appointment.id == rx_in.appointment_id)
    )
    appointment = result.scalars().first()
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if appointment.doctor.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the doctor assigned to this appointment can issue its prescription.")

    rx_id = str(uuid.uuid4())
    pdf_url = generate_prescription_pdf(
        rx_id=rx_id,
        doctor_name=appointment.doctor.user.full_name,
        doctor_council=appointment.doctor.license_council,
        doctor_reg=appointment.doctor.medical_license_number,
        doctor_degree=appointment.doctor.qualifications,
        patient_name=appointment.patient.user.full_name,
        patient_age="",
        patient_gender="",
        diagnosis=rx_in.diagnosis,
        meds=[m.dict() for m in rx_in.medications],
        advice=rx_in.advice_and_diet or "",
        follow_up=rx_in.follow_up_date or "",
        created_at=str(appointment.created_at)
    )

    prescription = Prescription(
        id=rx_id,
        consultation_id=appointment.consultation.id if appointment.consultation else None,
        doctor_id=appointment.doctor_id,
        patient_id=appointment.patient_id,
        diagnosis=rx_in.diagnosis,
        medications=[m.dict() for m in rx_in.medications],
        advice_and_diet=rx_in.advice_and_diet,
        follow_up_date=rx_in.follow_up_date,
        pdf_url=pdf_url
    )
    db.add(prescription)
    await db.flush()

    await create_and_dispatch_notification(
        db=db,
        user_id=appointment.patient.user_id,
        notification_type="prescription.issued",
        title="New digital prescription ready",
        body=f"Dr. {appointment.doctor.user.full_name} issued your prescription for {rx_in.diagnosis}.",
        action_url="/patient/prescriptions",
        metadata={"prescription_id": rx_id, "pdf_url": pdf_url},
    )

    if rx_in.follow_up_date:
        try:
            followup_dt = datetime.strptime(f"{rx_in.follow_up_date} 09:00", "%Y-%m-%d %H:%M")
            if followup_dt > datetime.utcnow():
                await schedule_job(
                    db=db,
                    job_type="rx_followup",
                    entity_type="Prescription",
                    entity_id=rx_id,
                    run_at=followup_dt,
                    idempotency_key=f"rx_followup:{rx_id}",
                )
        except ValueError:
            pass

    await db.commit()

    # Load doctor profile relationship
    refreshed = await db.execute(
        select(Prescription)
        .options(selectinload(Prescription.doctor).selectinload(Doctor.user))
        .filter(Prescription.id == prescription.id)
    )
    return refreshed.scalars().first()

@router.get("/patient/my-prescriptions", response_model=List[PrescriptionResponse])
async def get_patient_prescriptions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    pat_res = await db.execute(select(Patient).filter(Patient.user_id == current_user.id))
    patient = pat_res.scalars().first()
    if not patient:
        return []

    result = await db.execute(
        select(Prescription)
        .options(
            selectinload(Prescription.doctor).selectinload(Doctor.user),
            selectinload(Prescription.doctor).selectinload(Doctor.speciality)
        )
        .filter(Prescription.patient_id == patient.id)
        .order_by(Prescription.created_at.desc())
    )
    return result.scalars().all()

@router.get("/{prescription_id}/download")
async def download_prescription_pdf(
    prescription_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    rx_res = await db.execute(
        select(Prescription)
        .options(
            selectinload(Prescription.patient),
            selectinload(Prescription.doctor),
        )
        .filter(Prescription.id == prescription_id)
    )
    rx = rx_res.scalars().first()
    if not rx:
        raise HTTPException(status_code=404, detail="Prescription not found")
    if current_user.role != UserRole.ADMIN:
        is_patient = rx.patient and rx.patient.user_id == current_user.id
        is_doctor = rx.doctor and rx.doctor.user_id == current_user.id
        if not (is_patient or is_doctor):
            raise HTTPException(status_code=403, detail="Not authorized to download this prescription")

    filepath = os.path.join(settings.UPLOAD_DIR, "prescriptions", f"rx_{prescription_id}.pdf")
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="Prescription PDF not found on server")

    return FileResponse(filepath, media_type="application/pdf", filename=f"Prescription_{prescription_id[:8]}.pdf")
