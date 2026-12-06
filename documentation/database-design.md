# Telemedicine Platform - Relational Database Schema & Data Design

## 1. Entity Relationship Design

The database is built on **PostgreSQL** using strict foreign key constraints, primary keys (UUIDv4), index optimizations, and timestamp tracking (`created_at`, `updated_at`).

```
+----------------+       +-------------------+       +-----------------------+
|     users      |<------|     patients      |<------|      medical_records  |
+----------------+       +-------------------+       +-----------------------+
        |                          |
        |                          |
        v                          v
+----------------+       +-------------------+       +-----------------------+
|    doctors     |------>|   appointments    |<------|       payments        |
+----------------+       +-------------------+       +-----------------------+
        |                          |
        v                          v
+--------------------+   +-------------------+       +-----------------------+
| doctor_availability|   |   consultations   |------>|     prescriptions     |
+--------------------+   +-------------------+       +-----------------------+
```

---

## 2. Table Specifications & DDL

### 2.1 Enum Types
```sql
CREATE TYPE user_role AS ENUM ('patient', 'doctor', 'admin');
CREATE TYPE gender_type AS ENUM ('male', 'female', 'other');
CREATE TYPE doctor_verification_status AS ENUM ('pending', 'verified', 'rejected', 'suspended');
CREATE TYPE appointment_status AS ENUM ('pending_payment', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rescheduled');
CREATE TYPE payment_status AS ENUM ('created', 'authorized', 'captured', 'failed', 'refunded');
CREATE TYPE consultation_mode AS ENUM ('video', 'audio', 'chat');
```

### 2.2 Core Tables

#### `users`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK, DEFAULT gen_random_uuid() | Unique user identifier |
| `email` | VARCHAR(255) | UNIQUE, NOT NULL | User email address |
| `phone_number` | VARCHAR(20) | UNIQUE, NOT NULL | Mobile number (used for OTP/SMS) |
| `hashed_password` | VARCHAR(255) | NOT NULL | Bcrypt hashed password |
| `full_name` | VARCHAR(120) | NOT NULL | User's full legal name |
| `role` | user_role | NOT NULL, DEFAULT 'patient' | RBAC role |
| `is_active` | BOOLEAN | NOT NULL, DEFAULT true | Account status flag |
| `is_verified` | BOOLEAN | NOT NULL, DEFAULT false | Email/Phone verification flag |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Record creation timestamp |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Record modification timestamp |

#### `patients`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK, DEFAULT gen_random_uuid() | Primary key |
| `user_id` | UUID | FK -> users(id), ON DELETE CASCADE | Associated user record |
| `date_of_birth` | DATE | NULL | Date of birth |
| `gender` | gender_type | NULL | Gender |
| `blood_group` | VARCHAR(10) | NULL | E.g. 'O+', 'A-', etc. |
| `emergency_contact_name` | VARCHAR(120) | NULL | Next of kin name |
| `emergency_contact_phone`| VARCHAR(20) | NULL | Next of kin phone |
| `allergies` | TEXT | NULL | Known drug/food allergies |
| `chronic_conditions` | TEXT | NULL | E.g. Diabetes, Hypertension |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Record creation timestamp |

#### `specialities`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK, DEFAULT gen_random_uuid() | Primary key |
| `name` | VARCHAR(100) | UNIQUE, NOT NULL | E.g., General Physician, Dermatology |
| `code` | VARCHAR(50) | UNIQUE, NOT NULL | Code identifier (e.g. 'CARDIO') |
| `description` | TEXT | NULL | Description of symptoms treated |
| `icon_url` | VARCHAR(255) | NULL | Visual icon asset |
| `is_active` | BOOLEAN | NOT NULL, DEFAULT true | Availability status |

#### `doctors`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK, DEFAULT gen_random_uuid() | Primary key |
| `user_id` | UUID | FK -> users(id), ON DELETE CASCADE | Associated user record |
| `speciality_id` | UUID | FK -> specialities(id) | Primary specialty |
| `medical_license_number`| VARCHAR(100) | UNIQUE, NOT NULL | SMC/NMC registration number |
| `license_council` | VARCHAR(150) | NOT NULL | State Medical Council / NMC |
| `qualifications` | VARCHAR(255) | NOT NULL | E.g. 'MBBS, MD (Medicine)' |
| `years_of_experience` | INTEGER | NOT NULL, DEFAULT 0 | Years in practice |
| `consultation_fee` | NUMERIC(10, 2) | NOT NULL, DEFAULT 500.00 | Consultation fee in INR |
| `bio` | TEXT | NULL | Doctor introduction & clinical focus |
| `verification_status` | doctor_verification_status | NOT NULL, DEFAULT 'pending' | Credential verification status |
| `verification_notes` | TEXT | NULL | Admin feedback on approval/rejection |
| `rating` | NUMERIC(3, 2) | NOT NULL, DEFAULT 5.00 | Aggregate rating (1.00 - 5.00) |
| `languages_spoken` | VARCHAR(255) | NOT NULL, DEFAULT 'English, Hindi' | Comma-separated languages |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Record creation timestamp |

#### `doctor_availability`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK, DEFAULT gen_random_uuid() | Primary key |
| `doctor_id` | UUID | FK -> doctors(id), ON DELETE CASCADE | Associated doctor |
| `day_of_week` | SMALLINT | NOT NULL | 0=Monday ... 6=Sunday |
| `start_time` | TIME | NOT NULL | Daily slot start time (e.g. 09:00:00) |
| `end_time` | TIME | NOT NULL | Daily slot end time (e.g. 17:00:00) |
| `slot_duration_minutes` | INTEGER | NOT NULL, DEFAULT 30 | Duration of each consultation slot |
| `is_active` | BOOLEAN | NOT NULL, DEFAULT true | Schedule status |

#### `appointments`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK, DEFAULT gen_random_uuid() | Primary key |
| `patient_id` | UUID | FK -> patients(id) | Booking patient |
| `doctor_id` | UUID | FK -> doctors(id) | Assigned doctor |
| `appointment_date` | DATE | NOT NULL | Date of consultation |
| `start_time` | TIME | NOT NULL | Slot start time |
| `end_time` | TIME | NOT NULL | Slot end time |
| `status` | appointment_status | NOT NULL, DEFAULT 'pending_payment' | Current appointment status |
| `consultation_mode`| consultation_mode | NOT NULL, DEFAULT 'video' | Audio, Video, or Chat |
| `patient_notes` | TEXT | NULL | Symptoms entered by patient |
| `ai_intake_summary`| TEXT | NULL | Automated AI triage intake summary |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Creation timestamp |

#### `consultations`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK, DEFAULT gen_random_uuid() | Primary key |
| `appointment_id` | UUID | UNIQUE, FK -> appointments(id) | Linked appointment |
| `room_id` | VARCHAR(120) | UNIQUE, NOT NULL | WebRTC secure room token |
| `started_at` | TIMESTAMPTZ | NULL | Timestamp call commenced |
| `ended_at` | TIMESTAMPTZ | NULL | Timestamp call completed |
| `doctor_clinical_notes`| TEXT | NULL | Confidential doctor clinical notes |
| `patient_consent_given`| BOOLEAN | NOT NULL, DEFAULT true | Telemedicine guideline consent flag |
| `consent_timestamp`| TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Exact moment consent was confirmed |

#### `prescriptions`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK, DEFAULT gen_random_uuid() | Primary key |
| `consultation_id` | UUID | FK -> consultations(id) | Linked consultation |
| `doctor_id` | UUID | FK -> doctors(id) | Prescribing physician |
| `patient_id` | UUID | FK -> patients(id) | Recipient patient |
| `diagnosis` | VARCHAR(255) | NOT NULL | Clinical diagnosis |
| `medications` | JSONB | NOT NULL | Array of [{drug, strength, dosage, duration, instructions}] |
| `advice_and_diet` | TEXT | NULL | Lifestyle and dietary guidelines |
| `follow_up_date` | DATE | NULL | Recommended follow-up date |
| `pdf_url` | VARCHAR(255) | NULL | Path/URL to generated signed PDF |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Issuance timestamp |

#### `payments`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK, DEFAULT gen_random_uuid() | Primary key |
| `appointment_id` | UUID | FK -> appointments(id) | Linked appointment |
| `amount` | NUMERIC(10, 2) | NOT NULL | Transaction amount in INR |
| `currency` | VARCHAR(10) | NOT NULL, DEFAULT 'INR' | Currency code |
| `payment_gateway` | VARCHAR(50) | NOT NULL, DEFAULT 'razorpay' | Payment gateway provider |
| `gateway_order_id`| VARCHAR(100) | UNIQUE, NOT NULL | Gateway order ID |
| `gateway_payment_id`| VARCHAR(100) | NULL | Gateway payment reference ID |
| `gateway_signature`| VARCHAR(255) | NULL | Cryptographic payment signature |
| `status` | payment_status | NOT NULL, DEFAULT 'created' | Transaction state |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Creation timestamp |

#### `medical_records`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK, DEFAULT gen_random_uuid() | Primary key |
| `patient_id` | UUID | FK -> patients(id) | Document owner |
| `title` | VARCHAR(200) | NOT NULL | Record title (e.g., 'Blood Test 2026') |
| `record_type` | VARCHAR(50) | NOT NULL | E.g. 'Lab Report', 'Radiology', 'Prescription' |
| `file_path` | VARCHAR(255) | NOT NULL | Private object storage path |
| `file_size_bytes` | BIGINT | NOT NULL | File size |
| `mime_type` | VARCHAR(100) | NOT NULL | E.g. 'application/pdf', 'image/jpeg' |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Upload timestamp |

#### `audit_logs`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK, DEFAULT gen_random_uuid() | Primary key |
| `user_id` | UUID | NULL | User triggering action |
| `action` | VARCHAR(100) | NOT NULL | Action (e.g. 'VIEW_PRESCRIPTION', 'VERIFY_DOCTOR') |
| `entity_type` | VARCHAR(50) | NOT NULL | E.g. 'prescriptions', 'doctors' |
| `entity_id` | VARCHAR(100) | NOT NULL | Target entity ID |
| `ip_address` | VARCHAR(45) | NULL | Client IP address |
| `user_agent` | VARCHAR(255) | NULL | Client user agent |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Timestamp |

---

## 3. Database Indexes for Performance & Concurrency
- `CREATE INDEX idx_doctors_speciality ON doctors(speciality_id) WHERE verification_status = 'verified';`
- `CREATE UNIQUE INDEX idx_unique_active_slot ON appointments(doctor_id, appointment_date, start_time) WHERE status NOT IN ('cancelled');`
- `CREATE INDEX idx_appointments_patient ON appointments(patient_id, appointment_date);`
- `CREATE INDEX idx_prescriptions_patient ON prescriptions(patient_id);`
- `CREATE INDEX idx_audit_created ON audit_logs(created_at);`
