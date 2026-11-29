import React, { useState, useRef } from 'react';
import { Mic, MicOff, Send, Volume2, VolumeX, Sparkles, TrendingUp, Sprout, HeartPulse, IndianRupee, Loader2 } from 'lucide-react';
import { api } from '../services/api';

const DEMO_QUERIES = [
  "Show me the healthy crops of paddy and sugarcane in Salem district",
  "Show critical disease alerts in Tenkasi",
  "Show all coconut and banana parcels in Thoothukudi"
];

export default function AdminVoiceCopilot({ onApplyVoiceResult }) {
  const [query, setQuery] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [result, setResult] = useState(null);
  const recognitionRef = useRef(null);

  const speakResponse = (text) => {
    if (!voiceEnabled || !text || typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-IN';
    utterance.rate = 0.96;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const handleRunQuery = async (textToRun) => {
    const q = (textToRun ?? query).trim();
    if (!q) return;
    setQuery(q);
    setIsLoading(true);
    try {
      const res = await api.runAdminVoiceQuery(q);
      setResult(res);
      if (onApplyVoiceResult) {
        onApplyVoiceResult(res);
      }
      if (res?.speech_text) {
        speakResponse(res.speech_text);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMic = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      handleRunQuery(DEMO_QUERIES[0]);
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => setIsListening(true);
    rec.onend = () => setIsListening(false);
    rec.onerror = () => setIsListening(false);
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setQuery(transcript);
        handleRunQuery(transcript);
      }
    };
    recognitionRef.current = rec;
    rec.start();
  };

  const a = result?.analytics;

  return (
    <div className="bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 rounded-3xl p-5 sm:p-6 text-white shadow-lg border border-emerald-800/60 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-emerald-300" />
          </div>
          <div>
            <h3 className="font-bold text-sm sm:text-base tracking-tight flex items-center gap-2">
              <span>Interactive GIS Voice &amp; Analytics Assistant</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-semibold">
                Map-Synced
              </span>
            </h3>
            <p className="text-xs text-slate-300">
              Ask by voice or text to filter the map, compute healthy/unhealthy counts, average scores, and profit projections.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (isSpeaking) stopSpeaking();
            setVoiceEnabled((v) => !v);
          }}
          className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          {voiceEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-300" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
          <span>{isSpeaking ? 'Speaking...' : voiceEnabled ? 'Audio Reply On' : 'Muted'}</span>
        </button>
      </div>

      {/* Input Row */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleRunQuery(query);
        }}
        className="flex flex-wrap sm:flex-nowrap items-center gap-2"
      >
        <button
          type="button"
          onClick={toggleMic}
          className={`px-3.5 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
            isListening
              ? 'bg-rose-600 text-white animate-pulse'
              : 'bg-emerald-600 hover:bg-emerald-500 text-white'
          }`}
          title="Speak your GIS analytics query"
        >
          {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          <span>{isListening ? 'Listening...' : 'Speak'}</span>
        </button>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='Try: "Show me the healthy crops of paddy and sugarcane in Salem district"'
          className="flex-1 min-w-0 px-4 py-2.5 rounded-2xl bg-white/10 border border-white/20 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-400"
        />

        <button
          type="submit"
          disabled={isLoading || !query.trim()}
          className="px-4 py-2.5 rounded-2xl bg-white text-slate-900 hover:bg-emerald-50 disabled:opacity-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span>Analyze &amp; Map</span>
        </button>
      </form>

      {/* Quick Demo Prompts */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="text-slate-400 font-semibold mr-1">Try:</span>
        {DEMO_QUERIES.map((dq, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleRunQuery(dq)}
            className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-emerald-200 transition-colors cursor-pointer"
          >
            {dq}
          </button>
        ))}
      </div>

      {/* Spoken Reply & Rich Analytics Cards */}
      {a && (
        <div className="pt-3 border-t border-white/15 space-y-3">
          <div className="p-3 rounded-2xl bg-white/10 border border-white/15 flex items-start justify-between gap-3 text-xs text-emerald-100 leading-relaxed">
            <div className="flex items-start gap-2">
              <Volume2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <span>{result.speech_text}</span>
            </div>
            <button
              type="button"
              onClick={() => (isSpeaking ? stopSpeaking() : speakResponse(result.speech_text))}
              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shrink-0 cursor-pointer"
            >
              {isSpeaking ? 'Stop' : 'Replay'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-white/10 border border-white/10">
              <div className="text-[10px] uppercase font-bold text-slate-300 flex items-center gap-1">
                <Sprout className="w-3.5 h-3.5 text-emerald-300" />
                Matching Parcels
              </div>
              <div className="text-lg font-black text-white mt-0.5">{a.matching_parcels} <span className="text-[11px] font-normal text-slate-300">({a.total_area_acres} ac)</span></div>
            </div>

            <div className="p-3 rounded-2xl bg-white/10 border border-white/10">
              <div className="text-[10px] uppercase font-bold text-slate-300 flex items-center gap-1">
                <HeartPulse className="w-3.5 h-3.5 text-emerald-300" />
                Healthy vs Unhealthy
              </div>
              <div className="text-sm font-bold text-white mt-1">
                <span className="text-emerald-300">{a.healthy_count} Healthy ({a.healthy_pct}%)</span>
                <span className="text-slate-400 mx-1">/</span>
                <span className="text-rose-300">{a.unhealthy_count} Unhealthy</span>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-white/10 border border-white/10">
              <div className="text-[10px] uppercase font-bold text-slate-300 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-amber-300" />
                Avg Health Score
              </div>
              <div className="text-lg font-black text-amber-300 mt-0.5">{a.avg_health_score}%</div>
            </div>

            <div className="p-3 rounded-2xl bg-white/10 border border-white/10">
              <div className="text-[10px] uppercase font-bold text-slate-300 flex items-center gap-1">
                <IndianRupee className="w-3.5 h-3.5 text-emerald-300" />
                Est. Net Profit
              </div>
              <div className="text-lg font-black text-emerald-300 mt-0.5">₹{a.estimated_net_profit_inr.toLocaleString('en-IN')}</div>
            </div>
          </div>

          {a.crop_breakdown && a.crop_breakdown.length > 0 && (
            <div className="flex flex-wrap gap-2 text-[11px]">
              {a.crop_breakdown.map((cb) => (
                <span key={cb.crop} className="px-3 py-1 rounded-xl bg-white/10 border border-white/15 text-slate-100">
                  <b>{cb.crop}:</b> {cb.parcels} parcels &bull; {cb.area_acres} ac &bull; Est. Profit ₹{cb.est_profit_inr.toLocaleString('en-IN')}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
