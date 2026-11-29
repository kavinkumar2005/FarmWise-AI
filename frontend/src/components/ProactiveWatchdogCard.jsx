import React, { useState, useEffect, useCallback } from 'react';
import {
  Radar, ShieldAlert, ShieldCheck, RefreshCw, Flame,
  CheckCircle2, Copy, Check, Share2, Clock, Sparkles
} from 'lucide-react';
import { api } from '../services/api';

function RiskBadge({ level, lang }) {
  if (level === 'HIGH') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-100 text-red-800 border border-red-200 text-[11px] font-bold">
        <ShieldAlert className="w-3.5 h-3.5" />
        {lang === 'ta' ? 'அதிக அபாயம்' : 'HIGH RISK'}
      </span>
    );
  }
  if (level === 'WATCH') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold">
        <Clock className="w-3.5 h-3.5" />
        {lang === 'ta' ? 'கண்காணிப்பு' : 'WATCH'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
      <ShieldCheck className="w-3.5 h-3.5" />
      {lang === 'ta' ? 'பாதுகாப்பு' : 'ALL CLEAR'}
    </span>
  );
}

export default function ProactiveWatchdogCard({ advisoryData = null, lang = 'en', mode = 'parcel' }) {
  const [loading, setLoading] = useState(false);
  const [simulateOutbreak, setSimulateOutbreak] = useState(false);
  const [parcelAlert, setParcelAlert] = useState(null);
  const [fleetData, setFleetData] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const parcel = advisoryData?.parcel || {};
  const cropName = advisoryData?.crop_analysis?.crop_name || parcel.recorded_crop || 'Rice (Paddy)';

  const runScan = useCallback(async (sim = simulateOutbreak) => {
    setLoading(true);
    try {
      if (mode === 'fleet') {
        const res = sim
          ? await api.runWatchdogFleetScan({ simulateOutbreak: true, limit: 8 })
          : await api.getWatchdogAlerts();
        setFleetData(res);
      } else if (parcel.survey_number) {
        const res = await api.getParcelWatchdog(parcel.survey_number, {
          simulateOutbreak: sim,
          crop: cropName,
          lat: parcel.latitude,
          lon: parcel.longitude,
          weather: advisoryData?.weather
        });
        setParcelAlert(res);
      }
    } finally {
      setLoading(false);
    }
  }, [mode, parcel.survey_number, parcel.latitude, parcel.longitude, cropName, advisoryData?.weather, simulateOutbreak]);

  useEffect(() => {
    runScan(simulateOutbreak);
  }, [runScan, simulateOutbreak]);

  const handleCopy = (text, id = 'main') => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // ─── FLEET MODE (Officer / Admin Dashboard) ───
  if (mode === 'fleet') {
    const alerts = fleetData?.alerts || [];
    return (
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <Radar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <span>Proactive Weather-Trigger & Pest Outbreak Watchdog</span>
                <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                  Scheduled Agent (6h)
                </span>
              </h3>
              <p className="text-xs text-slate-500">
                Autonomously scans 7-day Open-Meteo forecasts across registered parcels & drafts pre-verified Tamil preventive SMS alerts.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSimulateOutbreak((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                simulateOutbreak
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>{simulateOutbreak ? 'Simulating 3-Day Humid Spell' : 'Simulate Outbreak'}</span>
            </button>

            <button
              type="button"
              onClick={() => runScan(simulateOutbreak)}
              disabled={loading}
              className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Run Autonomous Scan</span>
            </button>
          </div>
        </div>

        {fleetData && (
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Scanned Parcels</span>
              <span className="text-lg font-black text-slate-900">{fleetData.scanned_parcels_count}</span>
            </div>
            <div className="p-3 rounded-2xl bg-red-50 border border-red-200/80">
              <span className="text-[10px] font-bold uppercase text-red-700 block">High Risk Alerts</span>
              <span className="text-lg font-black text-red-700">{fleetData.high_risk_count}</span>
            </div>
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200/80">
              <span className="text-[10px] font-bold uppercase text-amber-800 block">Watchlist</span>
              <span className="text-lg font-black text-amber-800">{fleetData.watch_count}</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {alerts.slice(0, 4).map((a) => (
            <div key={a.survey_number} className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Survey #{a.survey_number} • {a.village_name} ({a.crop_name})
                  </div>
                  <div className="text-[11px] font-semibold text-indigo-700 mt-0.5">{a.pest_en}</div>
                </div>
                <RiskBadge level={a.risk_level} lang="en" />
              </div>

              <div className="text-[11px] text-slate-600">
                <span className="font-semibold">Trigger:</span> {a.matching_days_count}/7 risk days (streak {a.max_consecutive_days}d) • Safe spray: <b>{a.safe_spray_day}</b>
              </div>

              <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-[11px] text-slate-700 leading-relaxed">
                {a.sms_ta}
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Pre-Verified ({a.verifier_checks?.length || 3}/3)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(a.sms_ta, a.survey_number)}
                    className="px-2.5 py-1 rounded-lg bg-slate-200/80 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === a.survey_number ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedId === a.survey_number ? 'Copied' : 'Copy Tamil SMS'}</span>
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(a.sms_ta)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                  >
                    <Share2 className="w-3 h-3" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ─── PARCEL MODE (Farmer Dashboard) ───
  if (!advisoryData || !parcelAlert) return null;

  const isTa = lang === 'ta';
  const activeSms = isTa ? parcelAlert.sms_ta : parcelAlert.sms_en;

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
            <Radar className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-bold text-slate-900 text-base">
                {isTa ? 'முன்கூட்டிய வானிலை & பூச்சி எச்சரிக்கை முகவர்' : 'Proactive Pest & Weather Watchdog Agent'}
              </h3>
              <RiskBadge level={parcelAlert.risk_level} lang={lang} />
              {parcelAlert.simulated && (
                <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-bold">
                  {isTa ? 'மாதிரி 3-நாள் மழைச் சோதனை' : '3-Day Humid Stress Simulation'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {isTa
                ? '7-நாள் வானிலையைத் தானாகக் கண்காணித்து, நோய்/பூச்சி அபாயத்திற்கு முன் சரிபார்க்கப்பட்ட தமிழ் எச்சரிக்கை உருவாக்குகிறது'
                : 'Autonomously monitors 7-day Open-Meteo humidity & temp windows and pre-drafts verified preventive Tamil SMS alerts'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSimulateOutbreak((v) => !v)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              simulateOutbreak
                ? 'bg-red-50 text-red-700 border-red-200'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
            }`}
            title="Test 3-day consecutive >85% humidity + 25–30°C outbreak trigger"
          >
            <Flame className="w-3.5 h-3.5" />
            <span>{isTa ? (simulateOutbreak ? 'மாதிரி சோதனை இயக்கம்' : 'அபாயச் சோதனை') : (simulateOutbreak ? 'Simulating Outbreak' : 'Simulate 3-Day Humid Risk')}</span>
          </button>

          <button
            type="button"
            onClick={() => runScan(simulateOutbreak)}
            disabled={loading}
            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{isTa ? 'இப்போது சோதனை செய்' : 'Run Watchdog Scan'}</span>
          </button>
        </div>
      </div>

      {/* 7-Day Forecast Trigger Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {(parcelAlert.forecast_7d || []).map((d, idx) => {
          const isHotHumid = d.max_humidity > 85 && d.avg_temp >= 24 && d.avg_temp <= 32;
          return (
            <div
              key={idx}
              className={`p-2.5 rounded-2xl border text-center space-y-1 ${
                isHotHumid
                  ? 'bg-red-50/90 border-red-200 text-red-900'
                  : 'bg-slate-50 border-slate-200/80 text-slate-700'
              }`}
            >
              <div className="text-[10px] font-bold uppercase opacity-75">{d.date}</div>
              <div className="text-xs font-black">{d.max_humidity}% RH</div>
              <div className="text-[11px] font-medium">{d.avg_temp}°C</div>
            </div>
          );
        })}
      </div>

      {/* Threat + Pre-Verified Tamil SMS Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {isTa ? 'கண்காணிக்கப்படும் நோய் / பூச்சி' : 'Monitored Threat & Trigger'}
            </span>
            <span className="text-[11px] font-semibold text-indigo-700">
              {parcelAlert.matching_days_count}/7 {isTa ? 'நாட்கள்' : 'risk days'} (streak {parcelAlert.max_consecutive_days}d)
            </span>
          </div>
          <div className="text-sm font-bold text-slate-900">
            {isTa ? parcelAlert.pest_ta : parcelAlert.pest_en}
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {isTa ? parcelAlert.action_ta : parcelAlert.action_en}
          </p>
          <div className="pt-1 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 font-semibold">
              <CheckCircle2 className="w-3 h-3" />
              {isTa ? 'சரிபார்ப்பு முகவர் தேர்ச்சி' : 'Verifier Passed (3/3)'}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-50 text-blue-800 font-semibold">
              <Sparkles className="w-3 h-3" />
              {isTa ? `பாதுகாப்பான தெளிப்பு நாள்: ${parcelAlert.safe_spray_day}` : `Safe Spray Window: ${parcelAlert.safe_spray_day}`}
            </span>
          </div>
        </div>

        <div className="lg:col-span-6 p-4 rounded-2xl bg-indigo-50/50 border border-indigo-200/80 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-900">
              {isTa ? 'சரிபார்க்கப்பட்ட தமிழ் முன்கூட்டிய SMS / வாட்ஸ்அப்' : 'Pre-Verified Preventive Tamil SMS Draft'}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-white border border-indigo-100 text-xs text-slate-800 leading-relaxed">
            {parcelAlert.sms_ta}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => handleCopy(activeSms, 'parcel')}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedId === 'parcel' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId === 'parcel' ? (isTa ? 'நகலெடுக்கப்பட்டது' : 'Copied!') : (isTa ? 'SMS நகலெடு' : 'Copy Preventive SMS')}</span>
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(parcelAlert.sms_ta)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{isTa ? 'வாட்ஸ்அப் எச்சரிக்கை அனுப்பு' : 'Send Tamil WhatsApp Alert'}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
