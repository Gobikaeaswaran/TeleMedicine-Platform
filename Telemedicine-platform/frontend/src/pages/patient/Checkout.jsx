import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Clock, ArrowRight, CheckCircle2, Activity, LogOut, AlertCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const Checkout = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [booking, setBooking] = useState(null);
  const [bookingLoading, setBookingLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [paying, setPaying] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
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

  const handleExecutePayment = () => {
    if (!booking) return;
    setCheckoutError('');
    setPaying(true);
    setTimeout(() => {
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
          ai_intake_summary: booking.aiIntakeSummary || null
        };
        const savedAppointments = JSON.parse(localStorage.getItem('telemed_demo_appointments') || '[]');
        localStorage.setItem('telemed_demo_appointments', JSON.stringify([newAppointment, ...savedAppointments]));
        sessionStorage.removeItem('booking_details');
        setPaymentSuccess(true);
        setTimeout(() => navigate('/patient/appointments'), 2500);
      } catch (error) {
        console.error('Failed to save demo appointment', error);
        setCheckoutError('Could not save this demo appointment. Please try again.');
      } finally {
        setPaying(false);
      }
    }, 1500);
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
      {/* Top Navbar matching Screenshot 4 */}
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

      {/* Main Payment Card matching Screenshot 4 */}
      <main className="max-w-xl mx-auto px-4 py-10">
        <div className="bg-white rounded-3xl shadow-[0_8px_30px_rgba(0,0,0,0.06)] border border-slate-200/80 overflow-hidden">
          
          {/* Dark Navy Header with Shield Icon */}
          <div className="bg-[#121c2d] text-white p-6 sm:p-7 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-black uppercase text-sky-400 tracking-wider">
                DEMO CHECKOUT
              </span>
              <h1 className="text-xl font-bold text-white mt-1">Confirm & Pay Consultation Fee</h1>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-teal-300">
              <ShieldCheck className="w-6 h-6 stroke-[2]" />
            </div>
          </div>

          {/* Card Body */}
          <div className="p-6 sm:p-8 space-y-6">
            {checkoutError && (
              <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                <AlertCircle className="h-4 w-4 flex-shrink-0" /> {checkoutError}
              </div>
            )}
            {paymentSuccess ? (
              <div className="p-6 text-center space-y-3 bg-emerald-50 rounded-2xl border border-emerald-200">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h3 className="text-lg font-bold text-emerald-950">Demo booking confirmed</h3>
                <p className="text-xs text-emerald-700">
                  Your demo appointment with <strong>{booking.doctor?.name}</strong> is scheduled for <strong>{booking.date} at {booking.slot?.start} - {booking.slot?.end}</strong>. No payment was processed.
                </p>
                <p className="text-[11px] text-slate-400">Redirecting to your appointments...</p>
              </div>
            ) : (
              <>
                {/* Summary Table */}
                <div className="space-y-3 pb-4 border-b border-slate-100 text-xs">
                  <div className="flex justify-between items-center py-1">
                    <span className="text-slate-500 font-medium">Consulting Specialist:</span>
                    <span className="font-bold text-slate-900">{booking.doctor?.name}</span>
                  </div>

                  <div className="flex justify-between items-center py-1">
                    <span className="text-slate-500 font-medium">Speciality:</span>
                    <span className="font-semibold text-slate-700">{booking.doctor?.speciality}</span>
                  </div>

                  <div className="flex justify-between items-center py-1">
                    <span className="text-slate-500 font-medium">Date & Time:</span>
                    <span className="font-bold text-slate-800">{booking.date} at {booking.slot?.start} - {booking.slot?.end}</span>
                  </div>

                  <div className="flex justify-between items-center pt-2 text-sm border-t border-slate-100">
                    <span className="font-bold text-slate-900">Demo consultation fee:</span>
                    <span className="text-2xl font-black text-[#0084a8]">
                      ₹ {booking.fee}
                    </span>
                  </div>
                </div>

                {/* Select Payment Method */}
                <div className="space-y-2.5">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    SELECT PAYMENT METHOD
                  </label>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* UPI Option */}
                    <div 
                      onClick={() => setPaymentMethod('upi')}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center space-x-3 ${
                        paymentMethod === 'upi'
                          ? 'border-2 border-[#0084a8] bg-[#f0f9fb]'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        paymentMethod === 'upi' ? 'border-[#0084a8]' : 'border-slate-300'
                      }`}>
                        {paymentMethod === 'upi' && (
                          <div className="w-2 h-2 rounded-full bg-[#0084a8]"></div>
                        )}
                      </div>
                      <div>
                        <span className="font-bold text-xs text-slate-900 block leading-tight">UPI / QR Code</span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">GPay, PhonePe, Paytm</span>
                      </div>
                    </div>

                    {/* Card Option */}
                    <div 
                      onClick={() => setPaymentMethod('card')}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center space-x-3 ${
                        paymentMethod === 'card'
                          ? 'border-2 border-[#0084a8] bg-[#f0f9fb]'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        paymentMethod === 'card' ? 'border-[#0084a8]' : 'border-slate-300'
                      }`}>
                        {paymentMethod === 'card' && (
                          <div className="w-2 h-2 rounded-full bg-[#0084a8]"></div>
                        )}
                      </div>
                      <div>
                        <span className="font-bold text-xs text-slate-900 block leading-tight">Credit / Debit Card</span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">Visa, Mastercard</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2 text-[11px] text-amber-800 bg-amber-50/70 p-2.5 rounded-xl border border-amber-200/60">
                  <Clock className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>This demo does not charge a payment method or reserve a live appointment slot.</span>
                </div>

                {/* Submit Pay Button */}
                <button
                  type="button"
                  disabled={paying}
                  onClick={handleExecutePayment}
                  className="w-full py-3 bg-[#0084a8] hover:bg-[#007393] text-white rounded-xl font-bold text-xs sm:text-sm transition-all shadow-md flex items-center justify-center space-x-2"
                >
                  {paying ? (
                    <span>Processing Payment...</span>
                  ) : (
                    <>
                      <span>Simulate booking — no charge</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Checkout;
