import React, { useState, useEffect } from 'react';
import { ShieldCheck, AlertTriangle, Compass, CheckCircle2, XCircle, RefreshCw, MapPin, CloudRain } from 'lucide-react';
import { api } from '../services/api';

export default function AdminGeoVerificationPanel({ onFocusCoords }) {
  const [submissions, setSubmissions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const loadSubmissions = async () => {
    setIsLoading(true);
    try {
      const list = await api.getGeoVerificationSubmissions();
      setSubmissions(list);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, []);

  const handleAction = async (submissionId, action, notes) => {
    const updated = await api.reviewGeoVerificationSubmission(submissionId, action, notes);
    setSubmissions((prev) =>
      prev.map((s) => (s.submission_id === submissionId ? { ...s, ...updated } : s))
    );
    const label =
      action === 'VERIFY'
        ? 'Parcel Geo-Verified'
        : action === 'REJECT_SPOOF'
        ? 'Flagged as Spoof & Rejected'
        : '360° Multi-Angle Recapture Requested';
    setToast(label);
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-emerald-700" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm sm:text-base">
              Hybrid Anti-Spoofing Farmer Geo-Verification Queue
            </h3>
            <p className="text-xs text-slate-500">
              Cross-checks Device GPS, EXIF metadata, Cadastral Centroid (Haversine), Weather/Cloud Drift &amp; 360° Multi-Angle photos.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadSubmissions}
          disabled={isLoading}
          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Queue</span>
        </button>
      </div>

      {toast && (
        <div className="p-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {submissions.map((sub) => {
          const isSpoof = sub.verdict === 'SPOOF_DETECTED';
          const isNeeds360 = sub.verdict === 'NEEDS_360_RECAPTURE';
          return (
            <div
              key={sub.submission_id}
              className={`rounded-2xl p-4 border space-y-3 flex flex-col justify-between ${
                isSpoof
                  ? 'bg-rose-50/50 border-rose-200'
                  : isNeeds360
                  ? 'bg-amber-50/50 border-amber-200'
                  : 'bg-emerald-50/30 border-emerald-200'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                        {sub.submission_id}
                      </span>
                      <span className="text-xs font-bold text-slate-900">
                        Survey #{sub.survey_number}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1">
                      {sub.village}, {sub.district} &bull; <b>{sub.crop_name}</b> &bull; {sub.farmer_name_masked}
                    </div>
                  </div>

                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                    isSpoof
                      ? 'bg-rose-100 text-rose-800 border border-rose-300'
                      : isNeeds360
                      ? 'bg-amber-100 text-amber-800 border border-amber-300'
                      : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  }`}>
                    Trust: {sub.trust_score}%
                  </span>
                </div>

                {/* Coordinates Comparison */}
                <div className="bg-white/90 rounded-xl p-2.5 border border-slate-200/80 text-[11px] space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Cadastral Parcel:</span>
                    <span className="font-mono font-semibold text-slate-800">{sub.cadastral_lat}°N, {sub.cadastral_lon}°E</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Farmer Device GPS:</span>
                    <span className={`font-mono font-semibold ${isSpoof ? 'text-rose-700' : 'text-slate-800'}`}>
                      {sub.reported_lat}°N, {sub.reported_lon}°E
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-100">
                    <span className="text-slate-500">Haversine Offset:</span>
                    <span className={`font-bold ${sub.distance_km > 2 ? 'text-rose-700' : 'text-emerald-700'}`}>
                      {sub.distance_km} km {sub.distance_km > 5 ? '(SPOOF ALERT)' : sub.distance_km > 0.5 ? '(DRIFT)' : '(MATCH)'}
                    </span>
                  </div>
                </div>

                {/* Capture Mode & Weather */}
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                  <span className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-slate-700 inline-flex items-center gap-1">
                    <Compass className="w-3 h-3 text-emerald-600" />
                    {sub.capture_mode === '360_MULTI_ANGLE' ? `360° / ${sub.photo_count} Angles` : 'Single Photo'}
                  </span>
                  <span className={`px-2 py-0.5 rounded-lg border inline-flex items-center gap-1 ${
                    sub.poor_weather_drift ? 'bg-amber-100 border-amber-200 text-amber-900' : 'bg-white border-slate-200 text-slate-600'
                  }`}>
                    <CloudRain className="w-3 h-3" />
                    {sub.weather_condition}
                  </span>
                </div>

                {/* Hybrid 4-Signal Audit Checks */}
                <ul className="space-y-1 text-[11px]">
                  {(sub.checks || []).map((chk, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      {chk.passed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <span className="text-slate-700">
                        <b>{chk.name}:</b> {chk.detail}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Admin Action Buttons */}
              <div className="pt-2 border-t border-slate-200/70 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Status: <span className="text-slate-900">{sub.status}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleAction(sub.submission_id, 'VERIFY', 'Verified via hybrid geo-audit')}
                    disabled={sub.status === 'Verified'}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Verify
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(sub.submission_id, 'REJECT_SPOOF', 'Coordinates do not match cadastral parcel')}
                    disabled={sub.status === 'Rejected (Spoof Detected)'}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                  >
                    <XCircle className="w-3 h-3" />
                    Reject Spoof
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(sub.submission_id, 'REQUEST_360', 'Please capture 360° field panorama with clear sky')}
                    className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Ask 360° Photo
                  </button>
                  {onFocusCoords && (
                    <button
                      type="button"
                      onClick={() => onFocusCoords(sub.cadastral_lat, sub.cadastral_lon)}
                      className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1 ml-auto"
                    >
                      <MapPin className="w-3 h-3" />
                      Map
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
