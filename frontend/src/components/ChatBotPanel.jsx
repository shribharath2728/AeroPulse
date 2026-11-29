import React, { useState } from 'react';
import { Send, Loader2, Compass, Home, SunSnow, Users2, Sparkles } from 'lucide-react';
import { sendChatMessage } from '../api/client';

const STARTER_PROMPTS = [
  'Is it safe for an elderly person to walk outside right now?',
  'What is the cleanest time today to open my windows?',
  'How does today’s weather affect AQI and smog?',
];

function renderInlineBold(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-bold text-slate-950">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

function FormattedBotMessage({ content }) {
  const lines = String(content || '').split('\n');
  return (
    <div className="space-y-1.5 font-sans text-base leading-relaxed text-slate-800">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        if (/^[-*]\s+/.test(trimmed)) {
          const itemText = trimmed.replace(/^[-*]\s+/, '');
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-orange-500 font-bold mt-0.5">•</span>
              <span>{renderInlineBold(itemText)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBold(trimmed)}</p>;
      })}
    </div>
  );
}

export default function ChatBotPanel({ place, profile, envData, advisory, isLoadingAdvisory, advisoryError }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);

  const [adoptRoutine, setAdoptRoutine] = useState(true);
  const [adoptIndoor, setAdoptIndoor] = useState(true);
  const [adoptSeasonal, setAdoptSeasonal] = useState(true);

  const handleSend = async (textToSend) => {
    const text = (textToSend ?? input).trim();
    if (!text || !place || !envData || isSending) return;

    const nextHistory = [...messages, { role: 'user', content: text }];
    setMessages(nextHistory);
    if (!textToSend) setInput('');
    setIsSending(true);
    setError(null);

    try {
      const data = await sendChatMessage(text, messages, place, profile, envData);
      setMessages([...nextHistory, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      setError(err.message || 'Unable to reach Weather ChatBot.');
    } finally {
      setIsSending(false);
    }
  };

  const actions = advisory
    ? [
        { key: 'routine', label: 'Low-Emission Daily Routine', icon: Compass, data: advisory.routine, color: 'text-orange-600' },
        { key: 'indoor', label: 'Indoor Air Quality Hack', icon: Home, data: advisory.indoor, color: 'text-emerald-600' },
        { key: 'seasonal', label: 'Sustainable Alternative', icon: SunSnow, data: advisory.seasonal, color: 'text-amber-600' },
      ]
    : [];

  const totalCo2Week = (
    ((adoptRoutine ? Number(advisory?.routine?.emissionCo2Kg || 0) : 0) +
      (adoptIndoor ? Number(advisory?.indoor?.emissionCo2Kg || 0) : 0) +
      (adoptSeasonal ? Number(advisory?.seasonal?.emissionCo2Kg || 0) : 0)) *
    7
  ).toFixed(1);
  const communityCo2Week = Math.round(Number(totalCo2Week) * 50);

  return (
    <div className="space-y-6 animate-smooth-in">
      {/* Integrated Weather & Air ChatBot */}
      <div className="card-surface rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-orange-100 pb-4">
          <div className="flex items-center gap-3">
            <img
              src="/aeropulse-sun-cloud.jpg"
              alt="AeroPulse AI Assistant"
              className="w-11 h-11 rounded-2xl object-cover border border-orange-200 shadow-sm bg-[#FFFBF5]"
            />
            <div>
              <h2 className="font-serif text-xl font-bold tracking-tight text-slate-900">
                AeroPulse AI Assistant &amp; Action Plan
              </h2>
              <p className="text-sm text-slate-600">
                Ask about live weather, AQI, or explore your tailored routines for {place?.name}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-orange-100 text-orange-800 border border-orange-200">
            Live Data Grounded
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {STARTER_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => handleSend(q)}
              disabled={isSending}
              className="px-3.5 py-2 rounded-2xl bg-orange-50 hover:bg-orange-100 border border-orange-200 text-sm font-medium text-slate-800 text-left transition min-h-[42px] cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        <div
          aria-live="polite"
          className="space-y-3 min-h-[220px] max-h-[380px] overflow-y-auto p-4 rounded-2xl bg-orange-50/50 border border-orange-100"
        >
          {messages.length === 0 && (
            <div className="flex items-center gap-3 text-base text-slate-600">
              <img
                src="/aeropulse-sun-cloud.jpg"
                alt=""
                className="w-8 h-8 rounded-xl object-cover border border-orange-200 shrink-0"
              />
              <p>
                Hi! Ask me anything about today&apos;s weather, AQI, or safe outdoor times in {place?.name}.
              </p>
            </div>
          )}
          {messages.map((m, idx) =>
            m.role === 'user' ? (
              <div
                key={idx}
                className="p-3.5 rounded-2xl text-base leading-relaxed max-w-[85%] ml-auto bg-orange-500 text-white font-semibold shadow-sm"
              >
                {m.content}
              </div>
            ) : (
              <div key={idx} className="flex items-start gap-2.5 max-w-[90%] mr-auto">
                <img
                  src="/aeropulse-sun-cloud.jpg"
                  alt="AeroPulse AI"
                  className="w-8 h-8 rounded-xl object-cover border border-orange-200 shrink-0 mt-1 bg-[#FFFBF5]"
                />
                <div className="p-3.5 rounded-2xl bg-white border border-orange-200 shadow-sm">
                  <FormattedBotMessage content={m.content} />
                </div>
              </div>
            )
          )}
          {isSending && (
            <div className="flex items-center gap-2 text-base text-orange-700 font-medium">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Checking live weather &amp; AQI...</span>
            </div>
          )}
        </div>

        {error && (
          <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex gap-3"
        >
          <label htmlFor="chatbot-input" className="sr-only">
            Ask AeroPulse Weather ChatBot
          </label>
          <input
            id="chatbot-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about weather, AQI, routines, or safe outdoor hours..."
            className="flex-1 px-4 py-3 rounded-2xl bg-white border border-orange-200 text-base text-slate-900 placeholder-slate-400 min-h-[50px]"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            aria-label="Send message"
            className="px-5 py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-base flex items-center gap-2 min-h-[50px] disabled:opacity-50 cursor-pointer shadow-sm"
          >
            <Send className="w-5 h-5" />
            <span className="hidden sm:inline">Ask</span>
          </button>
        </form>
      </div>

      {/* Integrated Action Plan & Impact Section */}
      {isLoadingAdvisory && (
        <div className="card-surface rounded-3xl p-6 text-center space-y-2 animate-pulse">
          <Sparkles className="w-6 h-6 text-orange-500 mx-auto" />
          <p className="text-base font-bold text-slate-800">Generating real-time routines &amp; indoor air hacks for {place?.name}...</p>
        </div>
      )}

      {advisoryError && (
        <div role="alert" className="card-surface rounded-3xl p-5 border-rose-300 bg-rose-50 text-rose-800 text-sm sm:text-base">
          {advisoryError}
        </div>
      )}

      {advisory && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {actions.map(({ key, label, icon: Icon, data, color }) => (
              <div key={key} className="card-surface rounded-3xl p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <Icon className={`w-4 h-4 ${color}`} aria-hidden="true" />
                    <span>{label}</span>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-slate-900">{data?.title}</h3>
                  <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{data?.body}</p>
                </div>

                <div className="pt-3 border-t border-orange-100 space-y-2">
                  <div className="font-mono tabular-nums p-2.5 rounded-xl bg-orange-50 border border-orange-200 text-xs sm:text-sm font-semibold text-orange-900">
                    Cuts PM2.5 ~{data?.healthImpactPercent}% · Saves ~{data?.emissionCo2Kg} kg CO₂/day
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600">{data?.impactExplanation}</p>
                  <button
                    type="button"
                    onClick={() => handleSend(`Explain more about "${data?.title}" for ${place?.name}`)}
                    className="text-xs font-bold text-orange-600 hover:underline cursor-pointer"
                  >
                    Ask ChatBot about this →
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="card-surface rounded-3xl p-6 space-y-4" aria-live="polite">
            <div className="flex items-center gap-2 font-serif text-lg font-bold text-slate-900">
              <Users2 className="w-5 h-5 text-orange-500" aria-hidden="true" />
              <span>Community Impact Calculator (50 Households)</span>
            </div>
            <div className="flex flex-wrap gap-3">
              <label className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-orange-50 border border-orange-200 cursor-pointer text-sm sm:text-base text-slate-800">
                <input type="checkbox" checked={adoptRoutine} onChange={(e) => setAdoptRoutine(e.target.checked)} className="w-4 h-4 accent-orange-500" />
                <span>Daily Routine</span>
              </label>
              <label className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-orange-50 border border-orange-200 cursor-pointer text-sm sm:text-base text-slate-800">
                <input type="checkbox" checked={adoptIndoor} onChange={(e) => setAdoptIndoor(e.target.checked)} className="w-4 h-4 accent-orange-500" />
                <span>Indoor Hack</span>
              </label>
              <label className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-orange-50 border border-orange-200 cursor-pointer text-sm sm:text-base text-slate-800">
                <input type="checkbox" checked={adoptSeasonal} onChange={(e) => setAdoptSeasonal(e.target.checked)} className="w-4 h-4 accent-orange-500" />
                <span>Sustainable Alternative</span>
              </label>
            </div>
            <p className="text-sm sm:text-base text-slate-700">
              Your household saves <strong className="font-mono text-orange-700">{totalCo2Week} kg CO₂/week</strong>. If 50 neighbors join, your community prevents{' '}
              <strong className="font-mono text-emerald-700">{communityCo2Week} kg CO₂/week</strong>!
            </p>
          </div>
        </>
      )}
    </div>
  );
}
