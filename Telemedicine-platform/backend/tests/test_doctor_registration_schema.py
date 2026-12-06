from datetime import date

import pytest
from pydantic import ValidationError
from sqlalchemy import create_engine, inspect

from app.database.migrations import (
    _add_doctor_registration_columns,
    _add_patient_registration_columns,
)
from app.models.all_models import Gender, UserRole
from app.schemas.all_schemas import UserCreate


def test_doctor_registration_requires_profile_fields():
    with pytest.raises(ValidationError):
        UserCreate(
            full_name="Dr Example",
            email="doctor@example.com",
            phone_number="+911234567890",
            password="secure-pass",
            role=UserRole.DOCTOR,
        )


def test_patient_registration_accepts_health_measurements_without_doctor_fields():
    user = UserCreate(
        full_name="Patient Example",
        email="patient@example.com",
        phone_number="+911234567891",
        password="secure-pass",
        role=UserRole.PATIENT,
        date_of_birth=date(1990, 3, 10),
        height_cm=165.5,
        weight_kg=62.3,
    )

    assert user.height_cm == 165.5
    assert user.weight_kg == 62.3


def test_patient_registration_requires_birth_date_and_measurements():
    with pytest.raises(ValidationError):
        UserCreate(
            full_name="Patient Example",
            email="patient@example.com",
            phone_number="+911234567891",
            password="secure-pass",
            role=UserRole.PATIENT,
        )


def test_patient_registration_rejects_invalid_measurements():
    with pytest.raises(ValidationError):
        UserCreate(
            full_name="Patient Example",
            email="patient@example.com",
            phone_number="+911234567891",
            password="secure-pass",
            role=UserRole.PATIENT,
            date_of_birth=date(1990, 3, 10),
            height_cm=0,
            weight_kg=62,
        )


def test_doctor_registration_rejects_future_graduation_year():
    with pytest.raises(ValidationError, match="Passed-out year cannot be in the future"):
        UserCreate(
            full_name="Dr Example",
            email="doctor@example.com",
            phone_number="+911234567890",
            password="secure-pass",
            role=UserRole.DOCTOR,
            date_of_birth=date(1985, 1, 1),
            gender=Gender.OTHER,
            qualifications="MBBS",
            passed_out_year=date.today().year + 1,
        )


def test_doctor_registration_migration_is_safe_to_repeat():
    engine = create_engine("sqlite:///:memory:")
    try:
        with engine.begin() as connection:
            connection.exec_driver_sql("CREATE TABLE doctors (id VARCHAR(36) PRIMARY KEY)")
            _add_doctor_registration_columns(connection)
            _add_doctor_registration_columns(connection)

            columns = {column["name"] for column in inspect(connection).get_columns("doctors")}
            assert {"date_of_birth", "gender", "passed_out_year"}.issubset(columns)
    finally:
        engine.dispose()


def test_patient_measurement_migration_is_safe_to_repeat():
    engine = create_engine("sqlite:///:memory:")
    try:
        with engine.begin() as connection:
            connection.exec_driver_sql("CREATE TABLE patients (id VARCHAR(36) PRIMARY KEY)")
            _add_patient_registration_columns(connection)
            _add_patient_registration_columns(connection)

            columns = {column["name"] for column in inspect(connection).get_columns("patients")}
            assert {"height_cm", "weight_kg"}.issubset(columns)
    finally:
        engine.dispose()
