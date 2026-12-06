# Telemedicine Platform - Comprehensive Requirements Document (SRS)

## 1. Executive Summary & Product Objective
The Telemedicine Platform is a secure, compliant, full-stack digital healthcare consultation ecosystem designed for Indian and emerging healthcare markets. It enables patients to book video/audio appointments with verified doctors, undergo AI-assisted clinical pre-intake, execute digital payments, receive legally binding digital prescriptions, and manage encrypted medical records.

---

## 2. User Roles & Capabilities

### 2.1 Patient
- **Onboarding & Auth**: Phone OTP / Email authentication with explicit Indian Telemedicine Practice Guidelines consent and DPDP Act data privacy agreement.
- **AI Clinical Pre-Intake**: Multi-lingual conversational intake collecting chief complaints, duration, symptoms, severity, and red-flag screening (referral to emergency care if red flags detected).
- **Doctor Discovery**: Filter by specialty (Cardiology, Dermatology, General Medicine, Pediatrics, etc.), language, consultation fee, rating, and earliest slot availability.
- **Booking & Slot Reservation**: Real-time 5-minute atomic slot lock pending payment.
- **Payments**: Integrated Razorpay checkout (UPI, Cards, NetBanking, Wallets).
- **Consultation Room**: WebRTC HD video/audio conferencing, real-time in-call text chat, screen sharing, and diagnostic report sharing.
- **Medical Records & Prescriptions**: Access digital prescriptions with doctor signature/registration number, medication reminders, and downloadable PDF records.

### 2.2 Doctor
- **Onboarding & Verification**: Identity verification, State Medical Council (SMC) / National Medical Commission (NMC) registration number validation, qualification degree uploads, and admin approval gate.
- **Availability & Schedule Management**: Granular slot configuration (e.g., 15-minute or 30-minute intervals), day-wise schedules, leave management, and consultation fee settings.
- **Clinical Dashboard**: Patient queue, access to AI-generated pre-intake summaries, past medical history, and lab report viewer.
- **Active Consultation**: WebRTC consultation interface with live clinical scratchpad and AI note-drafting assistance.
- **Prescription Generator**: Drug search, dosage, frequency, duration, dietary advice, follow-up date, and digital sign-off adhering to standard prescription formats.

### 2.3 Administrator
- **Doctor Credential Verification**: Review uploaded degrees, SMC/NMC registration certificates, approve/reject/suspend doctor profiles.
- **Specialty & Department Management**: Add/edit medical departments, tags, and standard symptoms.
- **Financial & Operational Auditing**: Track all transactions, platform commissions, doctor payouts, refund disputes, and appointment status.
- **Compliance & Security Audit Logs**: Tamper-evident logs of all patient health information (PHI) accesses, administrative actions, and authorization changes.

---

## 3. Detailed Functional Requirements

### 3.1 Authentication & Authorization
- **FR-AUTH-01**: Secure JWT access tokens (15-minute validity) and refresh tokens (7-day validity with rotation).
- **FR-AUTH-02**: Role-Based Access Control (`patient`, `doctor`, `admin`) strictly enforced at API route level.
- **FR-AUTH-03**: Password hashing using `bcrypt` (work factor 12).

### 3.2 Appointment Booking & Concurrency Control
- **FR-APT-01**: Atomic slot locking: When a patient selects an available slot, it enters a `LOCKED` state for 300 seconds (5 minutes) in Redis/Database to prevent double booking.
- **FR-APT-02**: If payment succeeds within 5 minutes, appointment status transitions to `CONFIRMED`. If payment expires or fails, the lock is released.
- **FR-APT-03**: Rescheduling allowed up to 2 hours prior to scheduled consultation.

### 3.3 Payments & Transactions
- **FR-PAY-01**: Razorpay order generation on the backend with secure cryptographic signature verification (`hmac-sha256`) on callback/webhook.
- **FR-PAY-02**: Mock payment fallback mode enabled for development and testing environments.
- **FR-PAY-03**: Automated refund triggers if consultation is cancelled by doctor or platform.

### 3.4 AI Clinical Pre-Intake & Translation
- **FR-AI-01**: Conversational intake collects symptom onset, severity, and triggers emergency alert warnings if red flags (e.g., chest pain, acute breathlessness) are detected.
- **FR-AI-02**: Structured clinical summary generated for the doctor: Chief Complaint, History of Present Illness (HPI), and Current Medications.
- **FR-AI-03**: Multi-lingual support powered by BHASHINI / LLM architecture for Indian regional languages (Tamil, Hindi, Telugu, etc.).

### 3.5 Video Consultation & WebRTC
- **FR-CON-01**: Secure, end-to-end peer-to-peer WebRTC room generation with STUN/TURN server configuration.
- **FR-CON-02**: In-room doctor controls: mute/unmute, video toggle, screen share, end call, and instant prescription generation.

### 3.6 Prescriptions & Medical Records
- **FR-RX-01**: Digital prescription must contain Doctor Name, NMC Reg No., Patient Details, Diagnosis, Rx (Drug name, Strength, Dosage, Frequency, Duration), Instructions, Doctor Signature stamp, and Date.
- **FR-RX-02**: File storage for lab reports and prescriptions with private storage links (signed URLs with expiration).

---

## 4. Non-Functional Requirements (NFR)

| ID | Category | Requirement | Metric / Standard |
|---|---|---|---|
| NFR-01 | **Security** | End-to-end TLS 1.3 encryption for all data in transit; AES-256 for data at rest. | OWASP Top 10 compliance |
| NFR-02 | **Regulatory** | Compliance with Indian Telemedicine Practice Guidelines 2020 & DPDP Act 2023. | Patient consent logs recorded |
| NFR-03 | **Performance** | API response latency < 200ms (p95) for core endpoints; Video latency < 300ms. | FastAPI async I/O |
| NFR-04 | **Reliability** | 99.9% uptime for core booking and consultation services. | Health checks & Docker resilience |
| NFR-05 | **Auditability** | Complete immutable audit log of every PHI access, prescription issue, and credential change. | `audit_logs` table |
