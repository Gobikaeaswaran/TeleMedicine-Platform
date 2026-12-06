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


async def migrate_doctor_registration_columns(engine) -> None:
    async with engine.begin() as connection:
        await connection.run_sync(_add_doctor_registration_columns)
        await connection.run_sync(_add_patient_registration_columns)
