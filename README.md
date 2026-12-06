# Telemedicine Platform

A modern, production-ready, full-stack Telemedicine Consultation Platform tailored for Indian and global healthcare compliance (incorporating the **Indian Telemedicine Practice Guidelines 2020** and the **DPDP Act 2023**).

---

## 🌟 Key Features

1. **Patient Journey**:
   - Multi-lingual **AI Clinical Pre-Intake** (Screening chief complaints, red-flag emergency detection, automated doctor briefing).
   - Find verified doctors by specialty, languages, experience, fees, and ratings.
   - **Atomic Slot Locking** (5-minute lock prevents double booking).
   - **Razorpay Hosted Checkout** integration (UPI, Cards, NetBanking with development mock fallback).
   - High-definition peer-to-peer **WebRTC Video Consultation Room**.
   - Downloadable digitally signed **Prescription PDFs** adhering to NMC regulations.

2. **Doctor Journey**:
   - Verification status tracking (SMC / NMC state council registration number validation).
   - Real-time patient appointment queue with instant access to AI pre-intake summaries.
   - Live clinical scratchpad with active consultation controls.
   - One-click structured **Digital Prescription Generator** (Dosage, frequency, duration, diet, follow-up advice).

3. **Admin & Compliance Workbench**:
   - Doctor onboarding and credential KYC verification / rejection.
   - Specialty catalog management.
   - Financial ledger and consultation volume metrics.
   - Immutable security and PHI access audit logs.

---

## 📂 Project Architecture

```
telemedicine-platform/
├── frontend/                     # React 18 SPA (Vite + TailwindCSS + Lucide Icons)
│   ├── src/
│   │   ├── components/           # Navbar, AI Intake Modal, Video Controls
│   │   ├── pages/
│   │   │   ├── patient/          # Doctor Search, Checkout, Appointments, Prescriptions
│   │   │   ├── doctor/           # Consultation Queue, Profile & Fee Settings
│   │   │   └── admin/            # Doctor KYC Verification, Platform Overview & Audit
│   │   ├── services/             # Axios API client with JWT interceptor
│   │   ├── hooks/                # AuthContext & user session
│   │   └── assets/               # Static icons and assets
│   ├── Dockerfile
│   └── nginx.conf
├── backend/                      # Python FastAPI Async REST API
│   ├── app/
│   │   ├── auth/                 # OAuth2, JWT generation, Bcrypt security
│   │   ├── patients/             # Patient profiles and medical history
│   │   ├── doctors/              # Schedules, slot generator, specialties
│   │   ├── appointments/         # Atomic slot locks, booking confirmation
│   │   ├── consultations/        # WebRTC STUN/TURN signaling & clinical notes
│   │   ├── prescriptions/        # Digital Rx issuance & PDF generation
│   │   ├── payments/             # Razorpay order generation & signature verify
│   │   ├── admin/                # Doctor KYC reviews & audit logs
│   │   ├── database/             # SQLAlchemy async engine, session & seeder
│   │   ├── models/               # Relational ORM models
│   │   └── schemas/              # Pydantic v2 validation models
│   ├── Dockerfile
│   ├── requirements.txt
│   └── main.py
├── documentation/
│   ├── requirements.md           # Functional & Non-Functional Specifications (SRS)
│   ├── architecture.md           # System Architecture & Component Sequence Diagrams
│   ├── database-design.md        # Relational Schema Specification & Indexes
│   └── competitor-analysis.md    # Benchmarking vs Practo, Apollo 24/7, Tata 1mg
├── docker-compose.yml            # Multi-container orchestration (FastAPI, React, Postgres, Redis)
└── README.md
```

---

## 🚀 Quick Start (Local Docker Compose)

### 1. Run everything with Docker Compose
```bash
docker-compose up --build
```

- **Frontend App**: [http://localhost:3000](http://localhost:3000)
- **Backend API Docs (Swagger)**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **PostgreSQL**: Port `5432`
- **Redis**: Port `6379`

---

## 🔑 Pre-Seeded Demo Accounts

You can log in directly using the quick-login buttons on the login screen or using these credentials:

| Role | Email | Password | Details |
|---|---|---|---|
| **Patient** | `patient@telemed.com` | `Patient@123` | Rohan Verma (Pre-configured profile) |
| **Doctor** | `dr.sharma@telemed.com` | `Doctor@123` | Dr. Rajesh Sharma (General Medicine, Verified) |
| **Doctor** | `dr.ananya@telemed.com` | `Doctor@123` | Dr. Ananya Iyer (Dermatologist, Verified) |
| **Admin** | `admin@telemed.com` | `Admin@123` | Platform Administrator & KYC Verifier |

---

## 📜 Compliance & Safety Highlights

- **Emergency Referral Gate**: Clinical AI pre-intake automatically flags red-flag emergencies (chest pain, acute breathlessness, seizures) and instructs patients to seek emergency casualty care immediately.
- **Doctor Authority**: AI outputs remain assistive only; the treating physician retains full clinical authority and must review and approve all prescriptions.
- **Traceable Audit Log**: All credential verification and clinical access events are recorded in the `audit_logs` table.
