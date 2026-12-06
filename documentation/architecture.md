# Telemedicine Platform - System Architecture & Engineering Design

## 1. Architectural Overview

The Telemedicine Platform adopts a modern, decoupled three-tier micro-service ready architecture built around asynchronous REST APIs, real-time WebRTC communications, transactional data persistence, and event-driven background processing.

```
                           +---------------------------+
                           |   Client Applications     |
                           |   React 18 SPA (Vite)     |
                           +-------------+-------------+
                                         |
                                         | HTTPS (JSON REST & WSS)
                                         v
                           +---------------------------+
                           |  Reverse Proxy & Gateway  |
                           |       (Nginx / Traefik)   |
                           +-------------+-------------+
                                         |
                                         v
+---------------------------------------------------------------------------------+
|                               Backend API Service                               |
|                         FastAPI (Python 3.11+, AsyncIO)                         |
|                                                                                 |
|  +--------------+  +--------------+  +---------------+  +---------------------+  |
|  | Auth Module  |  | Patient API  |  |  Doctor API   |  |  Appointments API   |  |
|  +--------------+  +--------------+  +---------------+  +---------------------+  |
|  +--------------+  +--------------+  +---------------+  +---------------------+  |
|  | Consultations|  | Prescription |  | Payments API  |  |   Admin & Audit     |  |
|  +--------------+  +--------------+  +---------------+  +---------------------+  |
|                                                                                 |
|  +--------------------+  +----------------------+  +-------------------------+  |
|  | AI Intake Service  |  | Video Room Signaling |  | Background Worker Queue |  |
|  +--------------------+  +----------------------+  +-------------------------+  |
+---------+--------------------------+----------------------------+---------------+
          |                          |                            |
          v                          v                            v
+-------------------+      +--------------------+      +--------------------+
|  PostgreSQL 16    |      |    Redis Cache     |      |  Cloud Storage     |
|  Relational Store |      | Slot Locks & Queue |      |  Encrypted PHI/PDF |
+-------------------+      +--------------------+      +--------------------+
```

---

## 2. Component Decomposition

### 2.1 Frontend Presentation Tier (React + Vite + TailwindCSS / Modern UI)
- **Patient Portal**: Home dashboard, specialty search, doctor profile cards, interactive booking calendar, checkout screen, WebRTC video consultation room, prescription download, medical records locker.
- **Doctor Portal**: Daily schedule timeline, active consultation room with live clinical scratchpad, one-click digital prescription builder, patient history viewer, earnings overview.
- **Admin Portal**: Doctor credential approval workbench, specialty manager, financial transactions ledger, audit logs viewer.
- **Shared Components**: Modal dialogs, toast notifications, video call controls, responsive navigation bars, security consent popups.

### 2.2 Backend Application Tier (FastAPI Async Framework)
- **`app/auth`**: OAuth2 password flow, JWT generation, password hashing with bcrypt, role-based dependencies (`get_current_user`, `require_role`).
- **`app/patients`**: Profile management, medical records upload/download, consent tracking.
- **`app/doctors`**: Registration, qualification management, fee configuration, slot schedules.
- **`app/appointments`**: Atomic slot reservations, booking confirmation, cancellation/rescheduling.
- **`app/consultations`**: Session metadata, WebRTC room credentials (STUN/TURN tokens), clinical notes.
- **`app/prescriptions`**: Structured drug items, dosage directions, digital validation, automated PDF rendering.
- **`app/payments`**: Razorpay checkout order generation, webhook signature validation, mock payment gateway for testing.
- **`app/admin`**: Doctor KYC approvals, system analytics, specialty catalogs, audit log inspection.
- **`app/ai`**: AI pre-intake assistant, red-flag screening engine, multilingual translation wrapper.

### 2.3 Data & Storage Tier
- **PostgreSQL 16**: Primary ACID transactional database with indexed foreign keys, enum types, and audit logging.
- **Redis**: In-memory cache for distributed slot locking (`SETNX` with 300s TTL) and session throttling.
- **Local / S3 Storage**: Encrypted bucket for storing lab reports, uploaded medical tests, and signed PDF prescriptions.

---

## 3. Core Sequence Flows

### 3.1 Patient Booking & Slot Concurrency Sequence
```
Patient             Frontend               FastAPI Backend             Redis / DB               Razorpay
   |                    |                         |                         |                       |
   |--- Select Slot --->|                         |                         |                       |
   |                    |--- POST /slots/lock --->|                         |                       |
   |                    |                         |--- SETNX slot:id:lock ->|                       |
   |                    |                         |<-- Lock Acquired -------|                       |
   |                    |                         |--- Create Pending Apt --|                       |
   |                    |                         |--- Create Razorpay Order ---------------------->|
   |                    |                         |<-- order_id & key ------------------------------|
   |                    |<-- Order Details -------|                         |                       |
   |--- Pay Online ---->|                         |                         |                       |
   |                    |--- Submit Payment Info -------------------------------------------------->|
   |<-- Payment Success |                         |                         |                       |
   |                    |--- POST /payments/verify ------------------------>|                       |
   |                    |                         |-- Verify HMAC Signature |                       |
   |                    |                         |-- Confirm Apt & Release Lock                    |
   |                    |<-- Booking Confirmed ---|                         |                       |
```

### 3.2 Video Consultation & Digital Prescription Sequence
```
Doctor             Patient               WebRTC / Signaling Server              FastAPI Backend
  |                   |                              |                                 |
  |--- Join Call ---->|                              |                                 |
  |                   |--- Join Call --------------->|                                 |
  |<================== Peer-to-Peer Audio/Video Established ==========================>|
  |                   |                              |                                 |
  |--- Review HPI --->|                              |                                 |
  |--- Write Rx ----->|                              |                                 |
  |   (Drug, Dose)    |                              |--- POST /consultations/rx ----->|
  |                   |                              |                                 |-- Generate Rx
  |                   |                              |                                 |-- Log Audit
  |--- End Call ----->|                              |<-- Prescription Created --------|
  |                   |<-- Download Prescription --------------------------------------|
```

---

## 4. Security, Compliance & Data Protection
1. **Consent & Verification**: Every teleconsultation begins with explicit consent recorded in `consultations.patient_consent_given` with a timestamp and IP hash.
2. **Role-Based Access Control**: Strict dependency injection guards:
   - Patients can only access their own appointments, records, and prescriptions.
   - Doctors can only access patients with whom they have an active or past consultation.
   - Admins cannot modify clinical notes or prescriptions, ensuring medical data integrity.
3. **Data Protection at Rest & In Transit**:
   - TLS 1.3 enforced across all web and API traffic.
   - Passwords hashed using bcrypt (12 rounds).
   - Sensitive clinical reports stored with unique UUID filenames and accessed exclusively through short-lived signed URLs.
