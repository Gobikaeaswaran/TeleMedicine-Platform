import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Calendar,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
  Stethoscope,
  X,
} from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../hooks/useLanguage';

const RED_FLAG_KEYWORDS = [
  'chest pain',
  'heart attack',
  'unconscious',
  'stroke',
  'paralysis',
  'severe bleeding',
  'difficulty breathing',
  'shortness of breath',
  'coughing blood',
  'suicidal',
  'seizure',
  'collapsed',
];

const SPECIALTY_RULES = [
  { keywords: ['chest', 'heart', 'palpitation', 'bp', 'blood pressure'], code: 'CARDIO', name: 'Cardiology' },
  { keywords: ['skin', 'rash', 'itching', 'acne', 'eczema', 'hair'], code: 'DERMA', name: 'Dermatology' },
  { keywords: ['child', 'infant', 'baby', 'kid'], code: 'PEDIA', name: 'Pediatrics' },
  { keywords: ['bone', 'joint', 'knee', 'fracture', 'back pain'], code: 'ORTHO', name: 'Orthopedics' },
  { keywords: ['anxiety', 'stress', 'depression', 'insomnia', 'sleep'], code: 'PSYCH', name: 'Psychiatry & Therapy' },
  { keywords: ['fever', 'cold', 'cough', 'headache', 'migraine', 'throat', 'stomach', 'nausea', 'vomiting', 'digestion'], code: 'GENMED', name: 'General Medicine' },
];

const getQuickPrompts = (t) => [
  t('aiQuickPrompt1'),
  t('aiQuickPrompt2'),
  t('aiQuickPrompt3'),
  t('aiQuickPrompt4'),
];

const DISCLAIMER =
  'AI Health Assistant provides general health navigation and triage guidance only. It is not a medical diagnosis.';

const buildLocalChatFallback = (message, history = [], hospitalRecords = [], clinicalProfile = null) => {
  const lower = message.trim().toLowerCase();
  const flags = RED_FLAG_KEYWORDS.filter((kw) => lower.includes(kw));

  if (flags.length > 0) {
    return {
      reply: `I noticed urgent symptoms (${flags.join(', ')}). Please do not wait for an online consultation—call 112/108 or go to the nearest emergency department immediately.`,
      has_red_flags: true,
      emergency_warning: `EMERGENCY ADVICE: Critical red flag symptoms detected (${flags.join(', ')}). Please immediately visit the nearest emergency room or dial 112/108.`,
      recommended_speciality_name: 'Emergency Care (112 / 108)',
      suggested_actions: [],
      disclaimer: DISCLAIMER,
    };
  }

  if (['book', 'appointment', 'slot', 'schedule', 'consult'].some((w) => lower.includes(w))) {
    return {
      reply:
        'You can book an online video visit in 3 quick steps: open Find Doctor, pick a verified specialist and preferred time slot, and confirm your booking.',
      has_red_flags: false,
      suggested_actions: ['Find Doctor', 'View Appointments'],
      disclaimer: DISCLAIMER,
    };
  }

  if (['prescription', 'medicine', 'rx', 'tablet', 'refill'].some((w) => lower.includes(w))) {
    return {
      reply:
        'Your active and past digital prescriptions from verified doctors are available under My Prescriptions, where you can also download PDF copies.',
      has_red_flags: false,
      suggested_actions: ['My Prescriptions'],
      disclaimer: DISCLAIMER,
    };
  }

  if (['record', 'lab', 'report', 'test', 'glucose', 'cholesterol', 'hospital', 'discharge', 'scan', 'mri', 'xray'].some((w) => lower.includes(w))) {
    if (hospitalRecords.length > 0) {
      const summaryLines = hospitalRecords
        .slice(0, 3)
        .map((r) => `• ${r.title} (${r.record_type}${r.hospital_name ? ` — ${r.hospital_name}` : ''})`)
        .join('\n');
      const allergyNote = clinicalProfile?.allergies ? `\nKnown allergies on profile: ${clinicalProfile.allergies}` : '';
      return {
        reply: `Here are the latest hospital reports in your profile (${hospitalRecords.length} total):\n${summaryLines}${allergyNote}\n\nThese are automatically attached when you book a consultation.`,
        has_red_flags: false,
        suggested_actions: ['Health Records', 'Find Doctor'],
        disclaimer: DISCLAIMER,
      };
    }
    return {
      reply: 'You have no external hospital reports uploaded yet. Open My Profile or Health Records to upload previous reports or discharge summaries for your doctor.',
      has_red_flags: false,
      suggested_actions: ['Health Records'],
      disclaimer: DISCLAIMER,
    };
  }

  const findSpecialty = (text) => SPECIALTY_RULES.find((rule) => rule.keywords.some((kw) => text.includes(kw)));
  let matched = findSpecialty(lower);

  if (!matched && history.length > 0) {
    const recentUserText = history
      .slice(-4)
      .filter((m) => m.role === 'user')
      .map((m) => m.content.toLowerCase())
      .join(' ');
    matched = findSpecialty(recentUserText);
  }

  if (matched) {
    return {
      reply: `Based on what you shared, consulting a ${matched.name} specialist is recommended. Note how long the symptoms have lasted and any allergies for your doctor, stay hydrated, and rest.`,
      has_red_flags: false,
      recommended_speciality_code: matched.code,
      recommended_speciality_name: matched.name,
      suggested_actions: [`Find ${matched.name} Doctor`, 'View Appointments'],
      disclaimer: DISCLAIMER,
    };
  }

  return {
    reply:
      "I can help match your symptoms to the right specialist or guide you around your patient portal. Try describing what you're feeling (e.g., 'fever and cough') or choose a quick option below.",
    has_red_flags: false,
    suggested_actions: ['Find Doctor', 'View Appointments', 'My Prescriptions'],
    disclaimer: DISCLAIMER,
  };
};

const createWelcomeMessage = (patientName) => ({
  id: 'welcome',
  role: 'assistant',
  content: `Hi${patientName ? ` ${patientName.split(' ')[0]}` : ''}! I'm your TeleMedCare AI Health Assistant. Tell me your symptoms or ask for help finding a doctor, viewing appointments, or checking prescriptions.`,
  suggestedActions: [],
  hasRedFlags: false,
  emergencyWarning: null,
  recommendedSpecialityName: null,
});

const AIChatbot = ({
  isOpen: controlledOpen,
  onToggle,
  onNavigateTab,
  onSelectProposedBooking,
  patientName = '',
  preferredLanguage = 'English',
  hospitalRecords = [],
  clinicalProfile = null,
}) => {
  const langCtx = useLanguage();
  const t = langCtx?.t || ((k) => k);
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = typeof controlledOpen === 'boolean';
  const isOpen = isControlled ? controlledOpen : internalOpen;

  const setOpenState = (next) => {
    if (isControlled && onToggle) {
      onToggle(next);
    } else {
      setInternalOpen(next);
    }
  };

  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState(() => [createWelcomeMessage(patientName)]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  const handleReset = () => {
    setConversationId(null);
    setMessages([createWelcomeMessage(patientName)]);
    setInput('');
  };

  const handleActionClick = (actionLabel) => {
    if (!onNavigateTab) return;
    if (actionLabel === 'View Appointments') {
      onNavigateTab('Appointments');
      return;
    }
    if (actionLabel === 'My Prescriptions') {
      onNavigateTab('My Prescriptions');
      return;
    }
    if (actionLabel === 'Health Records') {
      onNavigateTab('Health Records');
      return;
    }
    if (actionLabel.startsWith('Find ')) {
      const specialty = actionLabel.replace(/^Find\s+/, '').replace(/\s+Doctor$/, '').trim();
      onNavigateTab('Find Doctor', specialty === 'Doctor' ? '' : specialty);
    }
  };

  const sendMessage = async (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || loading) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    if (textToSend === undefined) setInput('');
    setLoading(true);

    try {
      const patientContext = {
        blood_group: clinicalProfile?.blood_group || undefined,
        allergies: clinicalProfile?.allergies || undefined,
        chronic_conditions: clinicalProfile?.chronic_conditions || undefined,
        current_medications: clinicalProfile?.current_medications || undefined,
        uploaded_reports: hospitalRecords.slice(0, 4).map((r) => ({
          title: r.title,
          type: r.record_type,
          hospital: r.hospital_name || '',
        })),
      };

      const { data } = await api.post('/ai/chat', {
        message: trimmed,
        conversation_id: conversationId,
        history: historyPayload,
        preferred_language: preferredLanguage,
        patient_context: patientContext,
      });

      if (data.conversation_id) {
        setConversationId(data.conversation_id);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          hasRedFlags: Boolean(data.has_red_flags),
          emergencyWarning: data.emergency_warning || null,
          recommendedSpecialityName: data.recommended_speciality_name || null,
          recommendedDoctors: data.recommended_doctors || [],
          bookingProposal: data.booking_proposal || null,
          suggestedActions: data.suggested_actions || [],
        },
      ]);
    } catch {
      const fallback = buildLocalChatFallback(trimmed, historyPayload, hospitalRecords, clinicalProfile);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: fallback.reply,
          hasRedFlags: Boolean(fallback.has_red_flags),
          emergencyWarning: fallback.emergency_warning || null,
          recommendedSpecialityName: fallback.recommended_speciality_name || null,
          suggestedActions: fallback.suggested_actions || [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {isOpen && (
        <section
          aria-label="AI Health Assistant chat"
          className="mb-3 w-[calc(100vw-2.5rem)] sm:w-[390px] h-[520px] max-h-[80vh] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-teal-800 via-teal-700 to-cyan-700 px-4 py-3.5 text-white flex items-center justify-between flex-shrink-0">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="flex items-center space-x-1.5">
                  <h3 className="text-sm font-bold leading-tight">{t('aiAssistantTitle')}</h3>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                </div>
                <p className="text-[10px] text-teal-100 flex items-center space-x-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                  <span>{t('aiSubtitle')}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-1">
              <button
                type="button"
                onClick={handleReset}
                title={t('aiNewChatTooltip')}
                aria-label={t('aiNewChatTooltip')}
                className="p-1.5 rounded-xl hover:bg-white/15 text-teal-100 hover:text-white transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpenState(false)}
                title={t('aiCloseTooltip')}
                aria-label={t('aiCloseTooltip')}
                className="p-1.5 rounded-xl hover:bg-white/15 text-teal-100 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Disclaimer strip */}
          <div className="bg-teal-50/80 border-b border-teal-100 px-3.5 py-2 text-[10px] text-teal-900 leading-snug flex-shrink-0">
            <strong className="font-bold">{t('aiDisclaimerStrong')}</strong> {t('aiDisclaimerText')}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/70">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[85%] space-y-2`}>
                  {msg.hasRedFlags && msg.emergencyWarning && (
                    <div className="rounded-2xl border border-red-200 bg-red-50 p-3 text-xs text-red-900 space-y-1">
                      <div className="flex items-center space-x-1.5 font-bold text-red-700">
                        <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                        <span>{t('aiEmergencyHeader')}</span>
                      </div>
                      <p className="text-[11px] leading-relaxed">{msg.emergencyWarning}</p>
                    </div>
                  )}

                  <div
                    className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                      msg.role === 'user'
                        ? 'bg-[#008170] text-white rounded-br-none'
                        : 'bg-white border border-slate-200/80 text-slate-800 rounded-bl-none'
                    }`}
                  >
                    <p className="whitespace-pre-line">
                      {msg.id === 'welcome'
                        ? t('aiWelcomeMessage', { name: patientName ? patientName.split(' ')[0] : '' })
                        : msg.content.replace(/\*\*/g, '')}
                    </p>

                    {msg.recommendedSpecialityName && !msg.hasRedFlags && (
                      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center space-x-1.5 text-[11px] font-bold text-teal-700">
                        <Stethoscope className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>{t('aiSuggestedPrefix')} {msg.recommendedSpecialityName}</span>
                      </div>
                    )}

                    {msg.bookingProposal && !msg.hasRedFlags && (
                      <div className="mt-2.5 p-2.5 rounded-xl bg-teal-50/80 border border-teal-200 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-teal-900">
                          <span className="flex items-center space-x-1">
                            <Calendar className="w-3.5 h-3.5 text-teal-700" />
                            <span>{msg.bookingProposal.doctor_name}</span>
                          </span>
                          <span>₹{msg.bookingProposal.fee}</span>
                        </div>
                        <p className="text-[10px] text-teal-800">
                          {msg.bookingProposal.speciality} • {msg.bookingProposal.date} at {msg.bookingProposal.start_time}
                        </p>
                        {onSelectProposedBooking && (
                          <button
                            type="button"
                            onClick={() => onSelectProposedBooking(msg.bookingProposal)}
                            className="w-full py-1.5 rounded-lg bg-[#008170] hover:bg-[#006e5e] text-white text-[10px] font-bold transition-colors"
                          >
                            {t('aiReviewBookSlot')}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {msg.suggestedActions.map((action) => (
                        <button
                          key={action}
                          type="button"
                          onClick={() => handleActionClick(action)}
                          className="px-2.5 py-1 rounded-full bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-[10px] font-bold transition-colors"
                        >
                          {action} →
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {messages.length === 1 && (
              <div className="pt-1 space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {t('aiQuickQuestions')}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {getQuickPrompts(t).map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-slate-700 hover:text-teal-800 text-[11px] font-semibold transition-all shadow-2xs"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-none px-3.5 py-2.5 text-xs text-slate-500 flex items-center space-x-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-600 animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-600 animate-bounce [animation-delay:120ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-600 animate-bounce [animation-delay:240ms]" />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-slate-200 flex items-center space-x-2 flex-shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('aiInputPlaceholder')}
              aria-label={t('askAiAssistant')}
              className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send message"
              className="p-2.5 bg-[#008170] hover:bg-[#006e5e] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl transition-all shadow-xs"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpenState(!isOpen)}
        aria-label={isOpen ? t('closeAiChat') : t('openAiChat')}
        className="flex items-center space-x-2.5 px-4 py-3 rounded-full bg-gradient-to-r from-teal-700 to-[#008170] hover:from-teal-800 hover:to-[#006e5e] text-white shadow-xl border border-teal-500/40 transition-all hover:scale-[1.03] active:scale-95"
      >
        <div className="relative flex items-center justify-center">
          <MessageSquare className="w-5 h-5" />
          <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-teal-700" />
        </div>
        <span className="text-xs font-bold tracking-tight">
          {isOpen ? t('closeAiChat') : t('aiAssistantTitle')}
        </span>
      </button>
    </div>
  );
};

export default AIChatbot;
