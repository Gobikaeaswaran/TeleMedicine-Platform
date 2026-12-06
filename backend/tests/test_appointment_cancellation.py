from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from app.appointments.routes import cancel_appointment
from app.models.all_models import AppointmentStatus, UserRole


class FakeResult:
    def __init__(self, value):
        self.value = value

    def scalars(self):
        return self

    def first(self):
        return self.value


class FakeSession:
    def __init__(self, appointment):
        self.appointment = appointment
        self.committed = False

    async def execute(self, _statement):
        return FakeResult(self.appointment)

    async def commit(self):
        self.committed = True


def build_appointment(status=AppointmentStatus.CONFIRMED):
    return SimpleNamespace(
        patient=SimpleNamespace(user_id='patient-1'),
        doctor=SimpleNamespace(user_id='doctor-1'),
        status=status,
    )


@pytest.mark.asyncio
async def test_patient_can_cancel_own_confirmed_appointment():
    appointment = build_appointment()
    session = FakeSession(appointment)

    result = await cancel_appointment(
        'appointment-1',
        current_user=SimpleNamespace(id='patient-1', role=UserRole.PATIENT),
        db=session,
    )

    assert result == {'message': 'Appointment successfully cancelled'}
    assert appointment.status == AppointmentStatus.CANCELLED
    assert session.committed


@pytest.mark.asyncio
async def test_patient_cannot_cancel_another_patients_appointment():
    appointment = build_appointment()
    session = FakeSession(appointment)

    with pytest.raises(HTTPException) as error:
        await cancel_appointment(
            'appointment-1',
            current_user=SimpleNamespace(id='patient-2', role=UserRole.PATIENT),
            db=session,
        )

    assert error.value.status_code == 403
    assert appointment.status == AppointmentStatus.CONFIRMED
    assert not session.committed


@pytest.mark.asyncio
async def test_in_progress_appointment_cannot_be_cancelled():
    appointment = build_appointment(AppointmentStatus.IN_PROGRESS)
    session = FakeSession(appointment)

    with pytest.raises(HTTPException) as error:
        await cancel_appointment(
            'appointment-1',
            current_user=SimpleNamespace(id='patient-1', role=UserRole.PATIENT),
            db=session,
        )

    assert error.value.status_code == 409
    assert appointment.status == AppointmentStatus.IN_PROGRESS
    assert not session.committed
