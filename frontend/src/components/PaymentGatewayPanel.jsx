import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  Lock,
  QrCode,
  Receipt,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { generateQrMatrix } from '../utils/qrCode';
import { downloadPaymentReceiptPdf } from '../utils/pdfDownload';

const detectCardBrand = (digits) => {
  if (!digits) return 'CARD';
  if (/^4/.test(digits)) return 'VISA';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^(60|65|81|82|508)/.test(digits)) return 'RuPay';
  if (/^3[47]/.test(digits)) return 'Amex';
  return 'CARD';
};

const formatCardNumber = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
};

const formatExpiry = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
};

const QrCodeSvg = ({ value, size = 164 }) => {
  const matrix = useMemo(() => generateQrMatrix(value), [value]);
  if (!matrix || matrix.length === 0) return null;
  const count = matrix.length;
  const quiet = 2;
  const viewSize = count + quiet * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${viewSize} ${viewSize}`}
      role="img"
      aria-label="UPI Payment QR Code"
      className="rounded-xl bg-white"
    >
      <rect width={viewSize} height={viewSize} fill="#ffffff" />
      {matrix.map((row, r) =>
        row.map((cell, c) =>
          cell ? (
            <rect
              key={`${r}-${c}`}
              x={c + quiet}
              y={r + quiet}
              width={1}
              height={1}
              fill="#0f172a"
            />
          ) : null
        )
      )}
    </svg>
  );
};

const PaymentGatewayPanel = ({
  doctorName,
  speciality,
  consultMode = 'Video',
  bookingDate,
  slotLabel,
  fee,
  patientName = 'Patient',
  patientId = 'PAT-VERIFIED',
  paymentMethod,
  onChangePaymentMethod,
  onConfirmBooking,
  onCancel,
  onFinishToAppointments,
  finishButtonLabel = 'View My Appointments',
}) => {
  const [cardType, setCardType] = useState('Credit Card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState(() => (patientName || '').toUpperCase());
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [saveCard, setSaveCard] = useState(true);
  const [upiId, setUpiId] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [formError, setFormError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(300);

  // Countdown timer for 5-minute slot hold
  useEffect(() => {
    if (receipt) return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [receipt]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const qrRef = useMemo(
    () => `TM${Date.now().toString().slice(-8)}`,
    // Keep stable per checkout open
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [doctorName, bookingDate, slotLabel]
  );

  const upiUri = useMemo(() => {
    const note = `Consult ${doctorName || 'Doctor'} ${bookingDate || ''}`.trim();
    return `upi://pay?pa=telemedcare@icici&pn=TeleMedCare&am=${Number(fee) || 0}&cu=INR&tr=${qrRef}&tn=${encodeURIComponent(note)}`;
  }, [doctorName, bookingDate, fee, qrRef]);

  const cardDigits = cardNumber.replace(/\D/g, '');
  const cardBrand = detectCardBrand(cardDigits);

  const handleCopyUpi = () => {
    try {
      navigator.clipboard?.writeText('telemedcare@icici');
    } catch {
      // Ignore clipboard errors in non-HTTPS contexts
    }
    setCopiedUpi(true);
    window.setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleFillDemoCard = () => {
    setFormError('');
    setCardNumber('4532 8910 2345 6789');
    setCardHolder((patientName || 'PRIYA KANNAN').toUpperCase());
    setCardExpiry('12/28');
    setCardCvv('456');
  };

  const validateCardForm = () => {
    if (cardDigits.length < 15) {
      return 'Please enter a valid 16-digit credit or debit card number.';
    }
    if (!cardHolder.trim() || cardHolder.trim().length < 2) {
      return 'Please enter the cardholder name as shown on the card.';
    }
    const expiryMatch = /^(\d{2})\/(\d{2})$/.exec(cardExpiry.trim());
    if (!expiryMatch) {
      return 'Please enter expiry date in MM/YY format.';
    }
    const expMonth = Number(expiryMatch[1]);
    const expYear = 2000 + Number(expiryMatch[2]);
    if (expMonth < 1 || expMonth > 12) {
      return 'Please enter a valid expiry month (01–12).';
    }
    const now = new Date();
    if (expYear < now.getFullYear() || (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)) {
      return 'This card appears to be expired. Please use a valid card.';
    }
    if (!/^\d{3,4}$/.test(cardCvv.trim())) {
      return 'Please enter a valid 3 or 4 digit CVV.';
    }
    return '';
  };

  const handlePayNow = async () => {
    setFormError('');

    if (paymentMethod === 'card') {
      const err = validateCardForm();
      if (err) {
        setFormError(err);
        return;
      }
    }

    setProcessing(true);
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 900));
      const txnId = `TXN-${Date.now().toString().slice(-8)}`;
      const receiptId = `RCPT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
      const last4 = cardDigits.slice(-4) || '6789';

      const paymentMeta =
        paymentMethod === 'upi'
          ? {
              method: 'upi',
              methodLabel: 'UPI / QR Code',
              methodDetail: upiId.trim()
                ? `VPA: ${upiId.trim()} • Ref: ${qrRef}`
                : `QR Scan (telemedcare@icici) • UTR: UTR${Date.now().toString().slice(-9)}`,
              transactionId: txnId,
              receiptId,
            }
          : {
              method: 'card',
              methodLabel: `${cardType} (${cardBrand})`,
              methodDetail: `${cardBrand} ending in •••• ${last4}`,
              transactionId: txnId,
              receiptId,
            };

      if (onConfirmBooking) {
        await onConfirmBooking(paymentMeta);
      }

      setReceipt({
        ...paymentMeta,
        status: 'PAID',
        paidAt: new Date().toLocaleString(),
        patientName,
        patientId,
        doctorName,
        speciality,
        consultMode,
        appointmentDate: bookingDate,
        slotLabel,
        amount: fee,
      });
    } catch (error) {
      console.error('Payment failed:', error);
      setFormError('Could not complete payment. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // RECEIPT VIEW AFTER PAYMENT CONFIRMATION
  // ─────────────────────────────────────────────────────────────
  if (receipt) {
    return (
      <div className="bg-white rounded-3xl w-full overflow-hidden shadow-2xl border border-slate-100">
        <div className="bg-gradient-to-r from-[#064e3b] to-[#008170] text-white p-6 relative">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-emerald-100 text-[10px] font-bold uppercase tracking-wider">
                <CheckCircle2 className="w-3 h-3" />
                <span>Payment Successful</span>
              </span>
              <h3 className="text-lg font-black mt-2">Official Payment Receipt</h3>
              <p className="text-xs text-emerald-100 mt-0.5">
                Your appointment is confirmed and receipt is ready.
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center flex-shrink-0">
              <Receipt className="w-5 h-5 text-white" />
            </div>
          </div>
        </div>

        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Receipt ID & PAID Stamp */}
          <div className="flex items-center justify-between bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5">
            <div className="text-xs">
              <span className="text-[10px] font-bold text-emerald-700 uppercase block">Receipt No.</span>
              <span className="font-black text-slate-900">{receipt.receiptId}</span>
              <span className="text-[10px] text-slate-500 block mt-0.5">Txn ID: {receipt.transactionId}</span>
            </div>
            <span className="px-3 py-1 rounded-xl bg-emerald-600 text-white text-xs font-black tracking-wider shadow-xs">
              PAID
            </span>
          </div>

          {/* Appointment & Payment Breakdown */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Patient</span>
              <span className="font-bold text-slate-900">{receipt.patientName} ({receipt.patientId})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Doctor</span>
              <span className="font-bold text-slate-900">{receipt.doctorName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Speciality & Mode</span>
              <span className="font-semibold text-slate-800">{receipt.speciality} • {receipt.consultMode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Scheduled Slot</span>
              <span className="font-bold text-teal-800">{receipt.appointmentDate} • {receipt.slotLabel}</span>
            </div>
            <div className="border-t border-slate-200/80 pt-2 mt-2 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Method</span>
                <span className="font-bold text-slate-900">{receipt.methodLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Reference</span>
                <span className="font-semibold text-slate-700">{receipt.methodDetail}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Paid On</span>
                <span className="font-medium text-slate-700">{receipt.paidAt}</span>
              </div>
            </div>
            <div className="border-t border-slate-200 pt-2.5 mt-2 flex justify-between items-baseline">
              <span className="font-bold text-slate-900">Total Amount Paid</span>
              <span className="text-xl font-black text-emerald-700">₹{receipt.amount}.00</span>
            </div>
          </div>

          {/* Receipt Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              onClick={() => downloadPaymentReceiptPdf(receipt)}
              className="flex-1 py-3 px-4 border border-teal-600 text-teal-800 hover:bg-teal-50 rounded-2xl text-xs font-bold flex items-center justify-center space-x-1.5 transition-all"
            >
              <Download className="w-4 h-4" />
              <span>Download Receipt (PDF)</span>
            </button>
            <button
              type="button"
              onClick={() => onFinishToAppointments?.(receipt)}
              className="flex-1 py-3 px-4 bg-[#008170] hover:bg-[#006e5e] text-white rounded-2xl text-xs font-bold shadow-md flex items-center justify-center space-x-1.5 transition-all"
            >
              <span>{finishButtonLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────
  // PAYMENT CHECKOUT FORM (UPI QR + CREDIT/DEBIT CARD)
  // ─────────────────────────────────────────────────────────────
  return (
    <div className="bg-white rounded-3xl w-full overflow-hidden shadow-2xl border border-slate-100">
      {/* Header */}
      <div className="bg-[#0b1f33] text-white p-5 sm:p-6 relative flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-[10px] font-bold text-teal-300 uppercase tracking-widest">
              SECURE PAYMENT GATEWAY
            </span>
            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 text-[10px] font-bold">
              <Clock className="w-3 h-3" />
              <span>{mins}:{secs}</span>
            </span>
          </div>
          <h3 className="text-lg font-black mt-1">Confirm & Pay Consultation Fee</h3>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-10 h-10 rounded-2xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-teal-300">
            <ShieldCheck className="w-5 h-5" />
          </div>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10"
              aria-label="Close payment modal"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6 space-y-4 max-h-[78vh] overflow-y-auto">
        {/* Booking Summary */}
        <div className="space-y-1.5 text-xs bg-slate-50 rounded-2xl p-3.5 border border-slate-200/70">
          <div className="flex justify-between">
            <span className="text-slate-500 font-medium">Consulting Specialist:</span>
            <span className="font-bold text-slate-900">{doctorName} ({speciality})</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 font-medium">Date & Slot ({consultMode}):</span>
            <span className="font-bold text-teal-800">{bookingDate} • {slotLabel}</span>
          </div>
          <div className="flex justify-between items-baseline pt-1.5 border-t border-slate-200/80">
            <span className="text-xs font-bold text-slate-900">Total Amount Payable:</span>
            <span className="text-xl font-black text-teal-800">₹{fee}</span>
          </div>
        </div>

        {/* Select Payment Method */}
        <div className="space-y-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Select Payment Method
          </span>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                onChangePaymentMethod('upi');
                setFormError('');
              }}
              className={`p-3 rounded-2xl border text-left transition-all ${
                paymentMethod === 'upi'
                  ? 'border-2 border-[#008198] bg-teal-50/60 shadow-xs'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center space-x-2">
                <QrCode className={`w-4 h-4 ${paymentMethod === 'upi' ? 'text-[#008198]' : 'text-slate-400'}`} />
                <span className="font-bold text-xs text-slate-900">UPI / QR Code</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-1 pl-6">GPay, PhonePe, Paytm</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onChangePaymentMethod('card');
                setFormError('');
              }}
              className={`p-3 rounded-2xl border text-left transition-all ${
                paymentMethod === 'card'
                  ? 'border-2 border-[#008198] bg-teal-50/60 shadow-xs'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center space-x-2">
                <CreditCard className={`w-4 h-4 ${paymentMethod === 'card' ? 'text-[#008198]' : 'text-slate-400'}`} />
                <span className="font-bold text-xs text-slate-900">Credit / Debit Card</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-1 pl-6">Visa, Mastercard, RuPay</span>
            </button>
          </div>
        </div>

        {/* ─── OPTION A: UPI / QR CODE GENERATOR VIEW ─── */}
        {paymentMethod === 'upi' && (
          <div className="rounded-2xl border border-teal-200 bg-gradient-to-b from-teal-50/50 to-white p-4 space-y-3.5">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              {/* Dynamic Scannable QR Code */}
              <div className="bg-white p-2.5 rounded-2xl border-2 border-teal-600/30 shadow-sm flex flex-col items-center flex-shrink-0">
                <QrCodeSvg value={upiUri} size={148} />
                <span className="text-[9px] font-bold text-teal-800 uppercase tracking-wider mt-1.5">
                  Scan to Pay ₹{fee}
                </span>
              </div>

              <div className="flex-1 space-y-2.5 text-center sm:text-left">
                <div>
                  <span className="text-[10px] font-bold text-teal-800 uppercase tracking-wider flex items-center justify-center sm:justify-start space-x-1">
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Instant UPI QR Checkout</span>
                  </span>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Open <strong>Google Pay, PhonePe, Paytm,</strong> or any BHIM UPI app and scan this QR code to pay <strong>₹{fee}</strong>.
                  </p>
                </div>

                {/* Merchant UPI ID Box */}
                <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs">
                  <div className="text-left">
                    <span className="text-[9px] font-bold text-slate-400 uppercase block">Merchant UPI ID</span>
                    <span className="font-bold text-slate-800">telemedcare@icici</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 text-[10px] font-bold transition-colors"
                  >
                    {copiedUpi ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                {/* Supported Apps Pills */}
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                  {['GPay', 'PhonePe', 'Paytm', 'BHIM UPI'].map((app) => (
                    <span
                      key={app}
                      className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold border border-slate-200"
                    >
                      {app}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Optional Enter UPI ID */}
            <div className="pt-2 border-t border-slate-200/70 space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase block">
                Or Pay Using Your UPI ID (Optional)
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@okicici"
                  className="flex-1 min-w-[160px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <div className="flex items-center gap-1">
                  {['@okicici', '@ybl', '@paytm'].map((suffix) => (
                    <button
                      key={suffix}
                      type="button"
                      onClick={() => {
                        const base = (upiId.split('@')[0] || patientName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'user');
                        setUpiId(`${base}${suffix}`);
                      }}
                      className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 text-[10px] font-bold text-slate-600 hover:text-teal-800 border border-slate-200"
                    >
                      {suffix}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── OPTION B: CREDIT / DEBIT CARD FORM (Razorpay / Practo Style) ─── */}
        {paymentMethod === 'card' && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="inline-flex rounded-xl bg-white p-1 border border-slate-200">
                {['Credit Card', 'Debit Card'].map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setCardType(type)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all ${
                      cardType === type
                        ? 'bg-[#008198] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleFillDemoCard}
                className="inline-flex items-center space-x-1 text-[11px] font-bold text-[#008198] hover:underline"
              >
                <Sparkles className="w-3 h-3" />
                <span>Fill Demo Card</span>
              </button>
            </div>

            {/* Card Number */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">
                  {cardType} Number
                </label>
                <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-black text-slate-700">
                  {cardBrand}
                </span>
              </div>
              <div className="relative">
                <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={19}
                  value={cardNumber}
                  onChange={(e) => {
                    setCardNumber(formatCardNumber(e.target.value));
                    setFormError('');
                  }}
                  placeholder="4532 8910 2345 6789"
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold tracking-wider text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#008198]"
                />
              </div>
            </div>

            {/* Cardholder Name */}
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                Cardholder Name
              </label>
              <input
                type="text"
                value={cardHolder}
                onChange={(e) => {
                  setCardHolder(e.target.value);
                  setFormError('');
                }}
                placeholder="Name printed on card"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#008198]"
              />
            </div>

            {/* Expiry + CVV */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Valid Thru (MM/YY)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  value={cardExpiry}
                  onChange={(e) => {
                    setCardExpiry(formatExpiry(e.target.value));
                    setFormError('');
                  }}
                  placeholder="MM/YY"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#008198]"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  CVV / CVC
                </label>
                <div className="relative">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={cardCvv}
                    onChange={(e) => {
                      setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4));
                      setFormError('');
                    }}
                    placeholder="•••"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#008198]"
                  />
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
                </div>
              </div>
            </div>

            <label className="flex items-center space-x-2 text-[11px] text-slate-600 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={saveCard}
                onChange={(e) => setSaveCard(e.target.checked)}
                className="rounded border-slate-300 text-[#008198] focus:ring-[#008198]"
              />
              <span>Securely save card per RBI tokenization guidelines</span>
            </label>
          </div>
        )}

        {formError && (
          <div role="alert" className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold">
            {formError}
          </div>
        )}

        {/* Security Note */}
        <div className="flex items-center space-x-2 text-[10px] text-slate-500">
          <Lock className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
          <span>256-bit SSL Encrypted • Instant digital receipt generated after confirmation</span>
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-3 pt-1">
          {onCancel && (
            <button
              type="button"
              disabled={processing}
              onClick={onCancel}
              className="flex-1 py-3 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-2xl text-xs font-bold transition-all"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            disabled={processing}
            onClick={handlePayNow}
            className="flex-[2] py-3 px-4 bg-[#008198] hover:bg-[#006e82] disabled:opacity-60 text-white rounded-2xl text-xs font-bold shadow-md transition-all flex items-center justify-center space-x-1.5"
          >
            {processing ? (
              <span>
                {paymentMethod === 'upi'
                  ? 'Verifying UPI Scan & Generating Receipt...'
                  : 'Authorizing Card & Generating Receipt...'}
              </span>
            ) : (
              <>
                <span>
                  {paymentMethod === 'upi'
                    ? `Confirm UPI Scan & Pay ₹${fee}`
                    : `Pay ₹${fee} & Confirm Appointment`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PaymentGatewayPanel;
