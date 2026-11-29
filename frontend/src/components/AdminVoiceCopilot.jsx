import React, { useState, useRef } from 'react';
import { Mic, MicOff, Send, Volume2, VolumeX, Sparkles, TrendingUp, Sprout, HeartPulse, IndianRupee, Loader2, Languages } from 'lucide-react';
import { api, BACKEND_BASE } from '../services/api';

const DEMO_QUERIES = [
  "Show me the healthy crops of paddy and sugarcane in Tenkasi district",
  "Show critical disease alerts in Tenkasi",
  "Show all coconut and banana parcels in Thoothukudi"
];

export default function AdminVoiceCopilot({ onApplyVoiceResult }) {
  const [query, setQuery] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceLang, setVoiceLang] = useState('ta');
  const [result, setResult] = useState(null);
  const recognitionRef = useRef(null);
  const utteranceRef = useRef(null);
  const audioRef = useRef(null);

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setIsSpeaking(false);
  };

  const speakResponse = (text, langCode = voiceLang, force = false) => {
    if ((!voiceEnabled && !force) || !text || typeof window === 'undefined') return;
    if (force && !voiceEnabled) setVoiceEnabled(true);

    stopSpeaking();

    const synth = window.speechSynthesis;
    const voices = synth ? synth.getVoices() : [];
    const targetPrefix = langCode === 'ta' ? 'ta' : 'en';
    const nativeVoice =
      voices.find((v) => v.lang.toLowerCase() === (langCode === 'ta' ? 'ta-in' : 'en-in')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix));

    // If Tamil is requested and the browser/OS has no native Tamil voice,
    // use audio TTS stream so it speaks Tamil words instead of skipping to numbers only.
    if (langCode === 'ta' && !nativeVoice) {
      const cleanTa = text.replace(/,/g, '');
      const primaryUrl = `${BACKEND_BASE}/api/voice/speak?lang=ta&text=${encodeURIComponent(cleanTa)}`;
      const audio = new Audio(primaryUrl);
      audioRef.current = audio;
      setIsSpeaking(true);
      audio.onended = () => setIsSpeaking(false);
      audio.onerror = () => {
        // Fallback to direct Google TTS endpoint if backend host is offline
        const fallbackAudio = new Audio(
          `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(cleanTa.slice(0, 200))}&tl=ta&client=tw-ob`
        );
        audioRef.current = fallbackAudio;
        fallbackAudio.onended = () => setIsSpeaking(false);
        fallbackAudio.onerror = () => setIsSpeaking(false);
        fallbackAudio.play().catch(() => setIsSpeaking(false));
      };
      audio.play().catch(() => {
        audio.onerror?.();
      });
      return;
    }

    if (!synth) return;
    setTimeout(() => {
      try {
        synth.resume();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = langCode === 'ta' ? 'ta-IN' : 'en-IN';
        utterance.rate = langCode === 'ta' ? 0.92 : 0.96;
        utterance.pitch = 1.0;
        if (nativeVoice) utterance.voice = nativeVoice;

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);

        utteranceRef.current = utterance;
        setIsSpeaking(true);
        synth.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
    }, 60);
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
      const spoken = voiceLang === 'ta' ? (res?.speech_text_ta || res?.speech_text) : res?.speech_text;
      if (spoken) {
        speakResponse(spoken, voiceLang, false);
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
    rec.lang = voiceLang === 'ta' ? 'ta-IN' : 'en-IN';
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
  const activeSpeechText = voiceLang === 'ta' ? (result?.speech_text_ta || result?.speech_text) : result?.speech_text;

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 text-slate-900 shadow-xs border border-slate-200/80 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm sm:text-base tracking-tight text-slate-900">
              Interactive GIS Voice &amp; Analytics Assistant
            </h3>
            <p className="text-xs text-slate-500">
              Ask by voice or text to filter the map, compute healthy/unhealthy counts, average scores, and profit projections.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              setVoiceLang((l) => (l === 'ta' ? 'en' : 'ta'));
            }}
            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
            title="Switch assistant voice language"
          >
            <Languages className="w-3.5 h-3.5 text-emerald-700" />
            <span>{voiceLang === 'ta' ? 'தமிழ் Voice' : 'EN Voice'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (isSpeaking) stopSpeaking();
              setVoiceEnabled((v) => !v);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
              voiceEnabled
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
            }`}
          >
            {voiceEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-600" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500" />}
            <span>{isSpeaking ? 'Speaking...' : voiceEnabled ? 'Audio Reply On' : 'Muted'}</span>
          </button>
        </div>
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
              : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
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
          placeholder='Try: "Show me the healthy crops of paddy and sugarcane in Tenkasi district"'
          className="flex-1 min-w-0 px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
        />

        <button
          type="submit"
          disabled={isLoading || !query.trim()}
          className="px-4 py-2.5 rounded-2xl bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
        >
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span>Analyze &amp; Map</span>
        </button>
      </form>

      {/* Quick Demo Prompts */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="text-slate-500 font-semibold mr-1">Try:</span>
        {DEMO_QUERIES.map((dq, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleRunQuery(dq)}
            className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200/80 transition-colors cursor-pointer"
          >
            {dq}
          </button>
        ))}
      </div>

      {/* Spoken Reply & Rich Analytics Cards */}
      {a && (
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-start justify-between gap-3 text-xs text-slate-800 leading-relaxed">
            <div className="flex items-start gap-2">
              <Volume2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <span className="font-medium">{activeSpeechText}</span>
            </div>
            <button
              type="button"
              onClick={() => (isSpeaking ? stopSpeaking() : speakResponse(activeSpeechText, voiceLang, true))}
              className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shrink-0 cursor-pointer"
            >
              {isSpeaking ? 'Stop' : 'Replay'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1">
                <Sprout className="w-3.5 h-3.5 text-emerald-600" />
                Matching Parcels
              </div>
              <div className="text-lg font-black text-slate-900 mt-0.5">
                {a.matching_parcels} <span className="text-[11px] font-normal text-slate-500">({a.total_area_acres} ac)</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1">
                <HeartPulse className="w-3.5 h-3.5 text-emerald-600" />
                Healthy vs Unhealthy
              </div>
              <div className="text-sm font-bold text-slate-900 mt-1">
                <span className="text-emerald-700">{a.healthy_count} Healthy ({a.healthy_pct}%)</span>
                <span className="text-slate-400 mx-1">/</span>
                <span className="text-rose-600">{a.unhealthy_count} Unhealthy</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-amber-600" />
                Avg Health Score
              </div>
              <div className="text-lg font-black text-amber-600 mt-0.5">{a.avg_health_score}%</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200">
              <div className="text-[10px] uppercase font-bold text-emerald-800 flex items-center gap-1">
                <IndianRupee className="w-3.5 h-3.5 text-emerald-700" />
                Est. Net Profit
              </div>
              <div className="text-lg font-black text-emerald-700 mt-0.5">₹{a.estimated_net_profit_inr.toLocaleString('en-IN')}</div>
            </div>
          </div>

          {a.crop_breakdown && a.crop_breakdown.length > 0 && (
            <div className="flex flex-wrap gap-2 text-[11px]">
              {a.crop_breakdown.map((cb) => (
                <span key={cb.crop} className="px-3 py-1 rounded-xl bg-slate-100 border border-slate-200 text-slate-800">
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
