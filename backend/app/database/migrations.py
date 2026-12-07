from sqlalchemy import inspect
from sqlalchemy.engine import Connection


def _add_doctor_registration_columns(connection: Connection) -> None:
    columns = {column["name"] for column in inspect(connection).get_columns("doctors")}
    gender_type = "gender" if connection.dialect.name == "postgresql" else "VARCHAR(6)"
    new_columns = {
        "date_of_birth": "DATE",
        "gender": gender_type,
        "passed_out_year": "INTEGER",
    }

    for name, column_type in new_columns.items():
        if name not in columns:
            connection.exec_driver_sql(
                f"ALTER TABLE doctors ADD COLUMN {name} {column_type}"
            )

def _add_patient_registration_columns(connection: Connection) -> None:
    columns = {column["name"] for column in inspect(connection).get_columns("patients")}
    new_columns = {
        "height_cm": "FLOAT",
        "weight_kg": "FLOAT",
    }

    for name, column_type in new_columns.items():
        if name not in columns:
            connection.exec_driver_sql(
                f"ALTER TABLE patients ADD COLUMN {name} {column_type}"
            )


def _add_medical_record_columns(connection: Connection) -> None:
    if "medical_records" not in inspect(connection).get_table_names():
        return
    columns = {column["name"] for column in inspect(connection).get_columns("medical_records")}
    new_columns = {
        "hospital_name": "VARCHAR(200)",
        "doctor_name": "VARCHAR(150)",
        "report_date": "VARCHAR(20)",
        "notes": "TEXT",
        "original_filename": "VARCHAR(255)",
        "updated_at": "TIMESTAMP",
    }

    for name, column_type in new_columns.items():
        if name not in columns:
            connection.exec_driver_sql(
                f"ALTER TABLE medical_records ADD COLUMN {name} {column_type}"
            )


def _add_appointment_columns(connection: Connection) -> None:
    if "appointments" not in inspect(connection).get_table_names():
        return
    columns = {column["name"] for column in inspect(connection).get_columns("appointments")}
    if "reschedule_count" not in columns:
        connection.exec_driver_sql(
            "ALTER TABLE appointments ADD COLUMN reschedule_count INTEGER NOT NULL DEFAULT 0"
        )


def _add_notification_columns(connection: Connection) -> None:
    if "notifications" not in inspect(connection).get_table_names():
        return
    columns = {column["name"] for column in inspect(connection).get_columns("notifications")}
    new_columns = {
        "recipient_role": "VARCHAR(20)",
        "appointment_id": "VARCHAR(36)",
        "reminder_stage": "VARCHAR(60)",
        "idempotency_key": "VARCHAR(180)",
        "provider_name": "VARCHAR(50)",
        "provider_message_id": "VARCHAR(150)",
        "attempt_count": "INTEGER NOT NULL DEFAULT 0",
        "next_retry_at": "TIMESTAMP",
        "error_message": "TEXT",
        "sent_at": "TIMESTAMP",
        "failed_at": "TIMESTAMP",
    }

    for name, column_type in new_columns.items():
        if name not in columns:
            connection.exec_driver_sql(
                f"ALTER TABLE notifications ADD COLUMN {name} {column_type}"
            )

    indexes = {idx["name"] for idx in inspect(connection).get_indexes("notifications")}
    if "ix_notifications_idempotency_key" not in indexes:
        connection.exec_driver_sql(
            "CREATE UNIQUE INDEX IF NOT EXISTS ix_notifications_idempotency_key ON notifications (idempotency_key)"
        )


async def migrate_doctor_registration_columns(engine) -> None:
    async with engine.begin() as connection:
        await connection.run_sync(_add_doctor_registration_columns)
        await connection.run_sync(_add_patient_registration_columns)
        await connection.run_sync(_add_medical_record_columns)
        await connection.run_sync(_add_appointment_columns)
        await connection.run_sync(_add_notification_columns)
