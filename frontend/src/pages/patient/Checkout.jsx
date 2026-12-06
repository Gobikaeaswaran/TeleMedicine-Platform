import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Activity, LogOut, AlertCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import PaymentGatewayPanel from '../../components/PaymentGatewayPanel';

const Checkout = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [booking, setBooking] = useState(null);
  const [bookingLoading, setBookingLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [checkoutError, setCheckoutError] = useState('');

  useEffect(() => {
    const savedBooking = sessionStorage.getItem('booking_details');
    if (savedBooking) {
      try {
        const parsedBooking = JSON.parse(savedBooking);
        if (parsedBooking.doctor?.name && parsedBooking.date && parsedBooking.slot?.start && parsedBooking.slot?.end) {
          setBooking(parsedBooking);
        } else {
          navigate('/patient/find-doctors', { replace: true });
        }
      } catch (e) {
        console.error('Failed to read selected appointment details', e);
        navigate('/patient/find-doctors', { replace: true });
      }
    } else {
      navigate('/patient/find-doctors', { replace: true });
    }
    setBookingLoading(false);
  }, [navigate]);

  const handleConfirmBooking = async (paymentMeta = {}) => {
    if (!booking) return;
    setCheckoutError('');
    try {
      const newAppointment = {
        id: `demo-${Date.now()}`,
        doctor: {
          user: { full_name: booking.doctor.name },
          speciality: { name: booking.doctor.speciality }
        },
        appointment_date: booking.date,
        start_time: booking.slot.start,
        end_time: booking.slot.end,
        status: 'confirmed',
        consultation_mode: 'video',
        fee: booking.fee,
        receipt_id: paymentMeta.receiptId,
        transaction_id: paymentMeta.transactionId,
        payment_method: paymentMeta.methodLabel,
        ai_intake_summary: booking.aiIntakeSummary || null
      };
      const savedAppointments = JSON.parse(localStorage.getItem('telemed_demo_appointments') || '[]');
      localStorage.setItem('telemed_demo_appointments', JSON.stringify([newAppointment, ...savedAppointments]));
      sessionStorage.removeItem('booking_details');
    } catch (error) {
      console.error('Failed to save appointment', error);
      setCheckoutError('Could not save this appointment. Please try again.');
      throw error;
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  if (bookingLoading || !booking) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">Loading appointment details...</div>;
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans antialiased">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200/80 px-6 sm:px-10 py-3.5 flex items-center justify-between shadow-xs sticky top-0 z-30">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-[#0084a8] flex items-center justify-center text-white shadow-xs">
            <Activity className="w-5 h-5 stroke-[2.5]" />
          </div>
          <span className="text-lg font-bold text-slate-900 tracking-tight">TeleMedCare</span>
          <span className="text-[11px] font-semibold text-[#008170] bg-[#e6f7f5] border border-[#a3e3d9] px-2.5 py-0.5 rounded-full ml-1">
            Verified Doctors
          </span>
        </div>

        <div className="flex items-center space-x-6 text-sm">
          <Link to="/patient/find-doctors" className="text-slate-600 hover:text-slate-900 font-medium">
            Find Doctors
          </Link>
          <Link to="/patient/appointments" className="text-slate-600 hover:text-slate-900 font-medium">
            My Appointments
          </Link>
          <Link to="/patient/prescriptions" className="text-slate-600 hover:text-slate-900 font-medium">
            Prescriptions
          </Link>

          <div className="flex items-center space-x-2 pl-3 border-l border-slate-200">
            <div className="w-7 h-7 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-700">
              {user?.fullName?.[0]?.toUpperCase() || 'P'}
            </div>
            <span className="font-semibold text-xs text-slate-800">{user?.fullName || 'Patient'}</span>
            <button onClick={handleLogout} className="text-slate-400 hover:text-slate-600 ml-1">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Payment Card */}
      <main className="max-w-xl mx-auto px-4 py-10 space-y-4">
        {checkoutError && (
          <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            <AlertCircle className="h-4 w-4 flex-shrink-0" /> {checkoutError}
          </div>
        )}
        <PaymentGatewayPanel
          doctorName={booking.doctor?.name}
          speciality={booking.doctor?.speciality}
          consultMode="Video"
          bookingDate={booking.date}
          slotLabel={`${booking.slot?.start} - ${booking.slot?.end}`}
          fee={booking.fee}
          patientName={user?.fullName || 'Patient'}
          patientId={user?.id ? `PAT-${String(user.id).substring(0, 6).toUpperCase()}` : 'PAT-VERIFIED'}
          paymentMethod={paymentMethod}
          onChangePaymentMethod={setPaymentMethod}
          onConfirmBooking={handleConfirmBooking}
          onCancel={() => navigate('/patient/find-doctors')}
          onFinishToAppointments={() => navigate('/patient/appointments')}
        />
      </main>
    </div>
  );
};

export default Checkout;
