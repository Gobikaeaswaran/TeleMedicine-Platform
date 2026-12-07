import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  Video, VideoOff, Mic, MicOff, PhoneOff, Plus, Trash2, 
  CheckCircle2, Activity, LogOut, FileText, Download, ShieldCheck, Check
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import HospitalReportsSection from '../components/HospitalReportsSection';
import { fetchAssignedPatientReports } from '../utils/patientRecordsStore';

const ConsultationRoom = () => {
  const { appointmentId } = useParams();
  const navigate = useNavigate();
  const { token, user, logout } = useAuth();

  // Media state
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isAudioOn, setIsAudioOn] = useState(true);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const streamRef = useRef(null);
  const peerRef = useRef(null);
  const socketRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const stoppedRef = useRef(false);
  const makingOfferRef = useRef(false);
  const [room, setRoom] = useState(null);
  const [callStatus, setCallStatus] = useState('Checking appointment access...');
  const [remotePresent, setRemotePresent] = useState(false);
  const [retryAttempt, setRetryAttempt] = useState(0);

  // Clinical Prescription Generator state matching Screenshot 1
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [diagnosis, setDiagnosis] = useState('Acute Viral Bronchitis');
  const [medications, setMedications] = useState([
    { drug_name: 'Paracetamol', strength: '650mg', dosage: '1-0-1', duration: '3 days' }
  ]);
  const [advice, setAdvice] = useState('Maintain adequate hydration and rest.');
  const [followUp, setFollowUp] = useState('');
  const [issued, setIssued] = useState(false);
  const [isIssuingPrescription, setIsIssuingPrescription] = useState(false);
  const [prescriptionError, setPrescriptionError] = useState('');
  const [issuedPrescription, setIssuedPrescription] = useState(null);
  const [consultPatientName, setConsultPatientName] = useState('Patient');
  const [consultReports, setConsultReports] = useState([]);
  const [reportsError, setReportsError] = useState('');

  useEffect(() => {
    if (!appointmentId || !token || !user?.id || !user?.role) return undefined;
    let disposed = false;
    let remoteCandidates = [];
    let pendingOutgoingCandidates = [];
    let retryCount = 0;
    const stopMedia = () => streamRef.current?.getTracks().forEach((track) => track.stop());
    const sendSignal = (message) => {
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify({ ...message, sender: user.id }));
      } else if (message.type === 'candidate') {
        pendingOutgoingCandidates.push(message);
      }
    };
    const makeDoctorOffer = async (iceRestart = false) => {
      const peer = peerRef.current;
      if (disposed || user.role !== 'doctor' || !peer || socketRef.current?.readyState !== WebSocket.OPEN || makingOfferRef.current) return;
      if (iceRestart && peer.signalingState === 'have-local-offer') {
        try { await peer.setLocalDescription({ type: 'rollback' }); } catch { return; }
      }
      if (peer.signalingState !== 'stable') return;
      makingOfferRef.current = true;
      try {
        const offer = await peer.createOffer(iceRestart ? { iceRestart: true } : undefined);
        if (disposed) return;
        await peer.setLocalDescription(offer);
        sendSignal({ type: 'offer', description: peer.localDescription });
      } catch (error) {
        setCallStatus(`Unable to negotiate video: ${error.message}`);
      } finally {
        makingOfferRef.current = false;
      }
    };
    const connectSignaling = () => {
      if (disposed || stoppedRef.current || socketRef.current?.readyState === WebSocket.OPEN || socketRef.current?.readyState === WebSocket.CONNECTING) return;
      const base = (import.meta.env.VITE_API_URL || window.location.origin)
        .replace(/\/api\/v1\/?$/, '').replace(/^http/, 'ws').replace(/\/$/, '');
      const socket = new WebSocket(`${base}/api/v1/consultations/signal/${appointmentId}?token=${encodeURIComponent(token)}`);
      socketRef.current = socket;
      socket.onopen = () => {
        retryCount = 0;
        setCallStatus('Connected to secure consultation signaling. Waiting for the other participant...');
        pendingOutgoingCandidates.forEach((message) => socket.send(JSON.stringify({ ...message, sender: user.id })));
        pendingOutgoingCandidates = [];
      };
      socket.onmessage = async ({ data: raw }) => {
        let message;
        try { message = JSON.parse(raw); } catch { return; }
        if (message.sender === user.id) return;
        const peer = peerRef.current;
        if (!peer) return;
        if (message.type === 'consultation-ended') {
          stoppedRef.current = true;
          setRemotePresent(false);
          setCallStatus('The consultation was ended by the other participant.');
          if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
          peer.close();
          streamRef.current?.getTracks().forEach((track) => track.stop());
          socket.close(1000, 'Consultation ended');
          return;
        }
        if (message.type === 'participant-joined') {
          setCallStatus(`${message.role === 'doctor' ? 'Doctor' : 'Patient'} joined. Establishing live media...`);
          if (user.role === 'doctor' && message.role === 'patient') await makeDoctorOffer(true);
          if (user.role === 'patient' && message.role === 'doctor') sendSignal({ type: 'participant-ready' });
          return;
        }
        if (message.type === 'participant-left') {
          setRemotePresent(false);
          if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
          setCallStatus('The other participant disconnected. Waiting for them to rejoin...');
          return;
        }
        if (message.type === 'participant-ready' && user.role === 'doctor') {
          await makeDoctorOffer(true);
          return;
        }
        try {
          if (message.type === 'offer' && user.role === 'patient') {
            if (peer.signalingState !== 'stable') await peer.setLocalDescription({ type: 'rollback' });
            await peer.setRemoteDescription(message.description);
            const answer = await peer.createAnswer();
            await peer.setLocalDescription(answer);
            sendSignal({ type: 'answer', description: peer.localDescription });
            for (const candidate of remoteCandidates) await peer.addIceCandidate(candidate);
            remoteCandidates = [];
          } else if (message.type === 'answer' && user.role === 'doctor') {
            if (peer.signalingState === 'have-local-offer') await peer.setRemoteDescription(message.description);
            for (const candidate of remoteCandidates) await peer.addIceCandidate(candidate);
            remoteCandidates = [];
          } else if (message.type === 'candidate' && message.candidate) {
            if (peer.remoteDescription) await peer.addIceCandidate(message.candidate);
            else remoteCandidates.push(message.candidate);
          }
        } catch (error) {
          setCallStatus(`WebRTC negotiation failed: ${error.message}`);
        }
      };
      socket.onerror = () => setCallStatus('Signaling connection interrupted. Reconnecting...');
      socket.onclose = async (event) => {
        if (socketRef.current === socket) socketRef.current = null;
        if (disposed || stoppedRef.current) return;
        if (event.code === 4401 || event.code === 4403) {
          setCallStatus(event.reason || 'You are not authorized for this consultation.');
          return;
        }
        pendingOutgoingCandidates = [];
        if (user.role === 'doctor' && peerRef.current?.signalingState === 'have-local-offer') {
          try { await peerRef.current.setLocalDescription({ type: 'rollback' }); } catch { /* renegotiate after Redis reconnects */ }
        }
        setCallStatus('Signaling disconnected. Reconnecting...');
        retryCount += 1;
        reconnectTimerRef.current = window.setTimeout(connectSignaling, Math.min(1000 * (2 ** Math.min(retryCount, 4)), 15000));
      };
    };

    const startCall = async () => {
      stoppedRef.current = false;
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera and microphone require a secure HTTPS connection.');
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (disposed) { stream.getTracks().forEach((track) => track.stop()); return; }
        streamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
          localVideoRef.current.play().catch(() => {});
        }
        setCallStatus('Camera and microphone ready. Checking appointment access...');
        const { data } = await api.get(`/consultations/room/${appointmentId}`);
        if (disposed) return;
        setRoom(data);
        setConsultPatientName(data.patient_name);
        const peer = new RTCPeerConnection({ iceServers: data.ice_servers });
        peerRef.current = peer;
        stream.getTracks().forEach((track) => peer.addTrack(track, stream));
        peer.ontrack = ({ streams }) => {
          const remoteStream = streams?.[0];
          if (remoteStream && remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = remoteStream;
            setRemotePresent(true);
            setCallStatus('Live audio and video connected.');
            remoteStream.getTracks().forEach((track) => {
              track.onended = () => {
                if (remoteStream.getTracks().some((remoteTrack) => remoteTrack.readyState !== 'ended')) return;
                if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
                setRemotePresent(false);
                setCallStatus('The other participant ended their media stream.');
              };
            });
          }
        };
        peer.onicecandidate = ({ candidate }) => {
          if (candidate) sendSignal({ type: 'candidate', candidate });
        };
        peer.onconnectionstatechange = () => {
          if (peer.connectionState === 'connected') setCallStatus('Live audio and video connected.');
          else if (peer.connectionState === 'failed') {
            setCallStatus('Peer connection failed. Attempting an ICE restart...');
            if (user.role === 'doctor') makeDoctorOffer(true);
          } else if (peer.connectionState === 'disconnected') setCallStatus('Peer connection interrupted. Reconnecting...');
          else if (peer.connectionState === 'closed') setCallStatus('Call disconnected.');
        };
        connectSignaling();
      } catch (error) {
        if (!disposed) {
          const detail = error.response?.data?.detail || error.message || 'Could not join the appointment.';
          setCallStatus(streamRef.current ? `Camera is on. Consultation connection failed: ${detail}` : `Camera could not start: ${detail}`);
        }
      }
    };
    startCall();
    return () => {
      disposed = true;
      stoppedRef.current = true;
      window.clearTimeout(reconnectTimerRef.current);
      socketRef.current?.close(1000, 'Consultation room closed');
      socketRef.current = null;
      peerRef.current?.close();
      peerRef.current = null;
      stopMedia();
      streamRef.current = null;
    };
  }, [appointmentId, token, user?.id, user?.role, retryAttempt]);

  useEffect(() => {
    let active = true;
    const loadConsultContext = async () => {
      const resolvedPatientName = room?.patient_name || consultPatientName;
      try {
        const list = await fetchAssignedPatientReports({
          appointmentId,
          patientName: resolvedPatientName,
          token,
        });
        if (active) setConsultReports(list);
      } catch (err) {
        if (active) setReportsError(err?.message || 'Unable to load patient medical reports.');
      }
    };
    loadConsultContext();
    return () => {
      active = false;
    };
  }, [appointmentId, token, user?.id, room?.patient_name, consultPatientName]);

  const handleAddMedication = () => {
    setMedications([
      ...medications,
      { drug_name: '', strength: '', dosage: '1-0-1', duration: '5 days' }
    ]);
  };

  const handleRemoveMedication = (index) => {
    setMedications(medications.filter((_, i) => i !== index));
  };

  const handleMedChange = (index, field, value) => {
    const updated = [...medications];
    updated[index][field] = value;
    setMedications(updated);
  };

  const handleIssuePrescription = async (e) => {
    e.preventDefault();
    if (user?.role !== 'doctor' || !appointmentId) {
      setPrescriptionError('Only the assigned doctor can issue a prescription for this appointment.');
      return;
    }
    setIsIssuingPrescription(true);
    setPrescriptionError('');
    try {
      const { data } = await api.post('/prescriptions/create', {
        appointment_id: appointmentId,
        consultation_id: room?.consultation_id,
        diagnosis,
        medications,
        advice_and_diet: advice,
        follow_up_date: followUp || null,
      });
      setIssuedPrescription(data);
      setIssued(true);
    } catch (error) {
      setPrescriptionError(error.response?.data?.detail || 'Could not save the prescription. Please retry.');
    } finally {
      setIsIssuingPrescription(false);
    }
  };

  const handleDownloadIssuedPrescription = async () => {
    if (!issuedPrescription?.id) return;
    try {
      const { data } = await api.get(`/prescriptions/${issuedPrescription.id}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Prescription_${issuedPrescription.id.slice(0, 8)}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setPrescriptionError(error.response?.data?.detail || 'Could not download the saved prescription.');
    }
  };

  const handleEndCall = () => {
    stoppedRef.current = true;
    window.clearTimeout(reconnectTimerRef.current);
    socketRef.current?.close(1000, 'Participant ended the call');
    peerRef.current?.close();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    if (room?.consultation_id) api.post(`/consultations/room/${room.consultation_id}/end`).catch(() => {});
    navigate(user?.role === 'doctor' ? '/doctor/dashboard' : '/patient/dashboard');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans antialiased">
      {/* Top Navbar matching Screenshot 1 */}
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

        <div className="flex items-center space-x-5 text-sm">
          <Link to={user?.role === 'doctor' ? '/doctor/dashboard' : '/patient/dashboard'} className="text-[#0084a8] font-bold">
            {user?.role === 'doctor' ? 'My Queue & Schedule' : 'My Dashboard'}
          </Link>
          {user?.role === 'doctor' && <Link to="/doctor/profile" className="text-slate-600 hover:text-slate-900 font-medium">Doctor Profile</Link>}

          <div className="flex items-center space-x-2 pl-3 border-l border-slate-200">
            <div className="w-7 h-7 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-700">
              D
            </div>
            <span className="font-semibold text-xs text-slate-800">{user?.fullName || 'Account'}</span>
            <button onClick={handleLogout} className="text-slate-400 hover:text-slate-600 ml-1">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        
        {/* Active Teleconsultation Dark Header matching Screenshot 1 */}
        <div className="bg-[#121c2d] text-white rounded-2xl px-6 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shadow-md">
          <div>
            <span className="text-[10px] uppercase font-black text-sky-400 tracking-wider block">
              ACTIVE TELECONSULTATION
            </span>
            <h2 className="text-base font-bold text-white mt-0.5">
              {user?.role === 'doctor' ? `Consulting Patient: ${consultPatientName}` : `Video consultation with ${room?.doctor_name || 'your doctor'}`}
            </h2>
          </div>

          <div className="flex items-center space-x-3">
            <div className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 rounded-full text-xs font-semibold text-emerald-400 flex items-center space-x-1.5">
              <span className={`w-2 h-2 rounded-full ${remotePresent ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`}></span>
              <span>{room?.room_id || 'Consultation room'} · {callStatus}</span>
            </div>

            <button
              onClick={handleEndCall}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md flex items-center space-x-1.5 transition-all"
            >
              <PhoneOff className="w-3.5 h-3.5" />
              <span>End Consultation</span>
            </button>
          </div>
        </div>

        {/* 2-Column Split: Video Screen (Left) & Clinical Prescription Generator (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Two live participant feeds */}
          <div className={`${user?.role === 'doctor' ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-4`}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <section className="bg-[#0f172a] rounded-2xl overflow-hidden aspect-video relative flex items-center justify-center border border-slate-800 shadow-xl" aria-label="Patient video">
                <video ref={user?.role === 'patient' ? localVideoRef : remoteVideoRef} autoPlay playsInline muted={user?.role === 'patient'} className="absolute inset-0 h-full w-full object-cover" />
                {user?.role === 'doctor' && !remotePresent && <p className="relative z-10 rounded-lg bg-slate-950/70 px-3 py-2 text-xs text-slate-200">Waiting for patient video…</p>}
                {user?.role === 'patient' && !isVideoOn && <p className="relative z-10 rounded-lg bg-slate-950/70 px-3 py-2 text-xs text-slate-200">Your camera is off</p>}
                <span className="absolute bottom-3 left-3 rounded bg-black/60 px-2 py-1 text-xs font-semibold text-white">Patient{user?.role === 'patient' ? ' (You)' : ''}</span>
              </section>
              <section className="bg-[#0f172a] rounded-2xl overflow-hidden aspect-video relative flex items-center justify-center border border-slate-800 shadow-xl" aria-label="Doctor video">
                <video ref={user?.role === 'doctor' ? localVideoRef : remoteVideoRef} autoPlay playsInline muted={user?.role === 'doctor'} className="absolute inset-0 h-full w-full object-cover" />
                {user?.role === 'patient' && !remotePresent && <p className="relative z-10 rounded-lg bg-slate-950/70 px-3 py-2 text-xs text-slate-200">Waiting for doctor video…</p>}
                {user?.role === 'doctor' && !isVideoOn && <p className="relative z-10 rounded-lg bg-slate-950/70 px-3 py-2 text-xs text-slate-200">Your camera is off</p>}
                <span className="absolute bottom-3 left-3 rounded bg-black/60 px-2 py-1 text-xs font-semibold text-white">Doctor{user?.role === 'doctor' ? ' (You)' : ''}</span>
              </section>
            </div>
            <p role="status" className="text-center text-xs font-medium text-slate-600">{callStatus}</p>
            {!room && /failed|error|500|could not|unavailable/i.test(callStatus) && (
              <div className="flex justify-center"><button type="button" onClick={() => setRetryAttempt((attempt) => attempt + 1)} className="rounded-xl border border-teal-700 bg-white px-4 py-2 text-xs font-bold text-teal-800 hover:bg-teal-50">Retry connection</button></div>
            )}

            <div className="flex justify-center">
              <div className="flex items-center space-x-2 bg-slate-900/90 backdrop-blur-sm p-1.5 rounded-2xl border border-slate-700/80 shadow-md">
                <button
                  type="button"
                  aria-label={isAudioOn ? 'Mute microphone' : 'Unmute microphone'}
                  onClick={() => { const enabled = !isAudioOn; setIsAudioOn(enabled); streamRef.current?.getAudioTracks().forEach((track) => { track.enabled = enabled; }); }}
                  className={`p-2.5 rounded-xl transition-all ${
                    isAudioOn ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-red-500/20 text-red-400 border border-red-500/30'
                  }`}
                >
                  {isAudioOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  aria-label={isVideoOn ? 'Turn camera off' : 'Turn camera on'}
                  onClick={() => { const enabled = !isVideoOn; setIsVideoOn(enabled); streamRef.current?.getVideoTracks().forEach((track) => { track.enabled = enabled; }); }}
                  className={`p-2.5 rounded-xl transition-all ${
                    isVideoOn ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-red-500/20 text-red-400 border border-red-500/30'
                  }`}
                >
                  {isVideoOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={handleEndCall}
                  className="p-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white transition-all"
                >
                  <PhoneOff className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Assigned Patient Medical Reports inside Active Consultation Room */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-3">
              {reportsError ? (
                <p className="text-xs font-semibold text-red-700">{reportsError}</p>
              ) : (
                <HospitalReportsSection
                  records={consultReports}
                  token={token}
                  patientName={consultPatientName}
                  readOnly={true}
                  title={`Patient Medical Reports — ${consultPatientName}`}
                  subtitle="Authorized reports uploaded before or during consultation (newest first)"
                />
              )}
            </div>
          </div>

          {/* Right: Clinical Prescription Generator (5 Cols) matching Screenshot 1 */}
          {user?.role === 'doctor' && <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
              <FileText className="w-5 h-5 text-[#0084a8]" />
              <h3 className="font-bold text-slate-900 text-sm">Clinical Prescription Generator</h3>
            </div>

            {issued && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center justify-between">
                <div className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span className="font-semibold">Prescription generated & digitally signed!</span>
                </div>
                <button type="button" onClick={handleDownloadIssuedPrescription} className="px-2 py-0.5 bg-emerald-600 text-white rounded text-[10px] font-bold flex items-center space-x-1"
                >
                  <Download className="w-3 h-3" />
                  <span>PDF</span>
                </button>
              </div>
            )}

            <form onSubmit={handleIssuePrescription} className="space-y-3.5">
              {/* Doctor Confidential Notes */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  DOCTOR CONFIDENTIAL NOTES
                </label>
                <textarea
                  rows="2"
                  value={clinicalNotes}
                  onChange={(e) => setClinicalNotes(e.target.value)}
                  placeholder="Patient examination observation, differential diagnosis notes..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#0084a8]"
                />
              </div>

              {/* Definitive Diagnosis */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  DEFINITIVE DIAGNOSIS *
                </label>
                <input
                  type="text"
                  required
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  placeholder="e.g. Acute Viral Bronchitis / Atopic Dermatitis"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#0084a8]"
                />
              </div>

              {/* Rx Medications */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    RX MEDICATIONS
                  </label>
                  <button
                    type="button"
                    onClick={handleAddMedication}
                    className="text-[10px] font-bold text-[#0084a8] hover:underline flex items-center space-x-0.5"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Medicine</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {medications.map((med, idx) => (
                    <div key={idx} className="p-2.5 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1.5">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          required
                          value={med.drug_name}
                          onChange={(e) => handleMedChange(idx, 'drug_name', e.target.value)}
                          placeholder="e.g. Paracetamol"
                          className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                        <input
                          type="text"
                          required
                          value={med.strength}
                          onChange={(e) => handleMedChange(idx, 'strength', e.target.value)}
                          placeholder="e.g. 650mg"
                          className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2 items-center">
                        <input
                          type="text"
                          value={med.dosage}
                          onChange={(e) => handleMedChange(idx, 'dosage', e.target.value)}
                          placeholder="1-0-1"
                          className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                        <input
                          type="text"
                          value={med.duration}
                          onChange={(e) => handleMedChange(idx, 'duration', e.target.value)}
                          placeholder="3 days"
                          className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                        {medications.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMedication(idx)}
                            className="p-1.5 text-red-500 hover:text-red-700 flex justify-center"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Diet & Lifestyle Advice */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  DIET & LIFESTYLE ADVICE
                </label>
                <input
                  type="text"
                  value={advice}
                  onChange={(e) => setAdvice(e.target.value)}
                  placeholder="Maintain adequate hydration and rest."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#0084a8]"
                />
              </div>

              {/* Follow-up Date */}
              <div className="grid grid-cols-2 gap-3 items-end pt-1">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    FOLLOW-UP DATE
                  </label>
                  <input
                    type="date"
                    value={followUp}
                    onChange={(e) => setFollowUp(e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isIssuingPrescription}
                  className="w-full py-2.5 bg-[#00875a] hover:bg-[#007048] disabled:opacity-60 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center space-x-1.5"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>{isIssuingPrescription ? 'Saving prescription…' : 'Issue Prescription'}</span>
                </button>
              </div>
            </form>
            {prescriptionError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">{prescriptionError}</p>}
          </div>}
        </div>
      </div>
    </div>
  );
};

export default ConsultationRoom;
