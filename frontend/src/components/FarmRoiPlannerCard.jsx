import React, { useState, useMemo } from 'react';
import { Calculator, CheckSquare, Square, IndianRupee, Sparkles, CalendarCheck } from 'lucide-react';
import { tCrop } from '../utils/translations';

const CROP_ECONOMICS = {
  'Rice (Paddy)': { yieldPerAcre: 24.5, unit: 'Qtl', pricePerUnit: 2380, costPerAcre: 23500 },
  Coconut: { yieldPerAcre: 4200, unit: 'Nuts', pricePerUnit: 32, costPerAcre: 29500 },
  Maize: { yieldPerAcre: 28, unit: 'Qtl', pricePerUnit: 2280, costPerAcre: 18600 },
  Banana: { yieldPerAcre: 140, unit: 'Qtl', pricePerUnit: 1200, costPerAcre: 56000 },
  Sugarcane: { yieldPerAcre: 42, unit: 'Ton', pricePerUnit: 3150, costPerAcre: 53800 },
  Groundnut: { yieldPerAcre: 12.5, unit: 'Qtl', pricePerUnit: 6850, costPerAcre: 25800 },
  Cotton: { yieldPerAcre: 11.5, unit: 'Qtl', pricePerUnit: 7150, costPerAcre: 34000 }
};

export default function FarmRoiPlannerCard({ advisoryData, lang = 'en' }) {
  if (!advisoryData) return null;

  const parcel = advisoryData.parcel || {};
  const cropName = advisoryData.crop_analysis?.crop_name || parcel.recorded_crop || 'Rice (Paddy)';
  const soil = advisoryData.soil_profile || {};
  const weather = advisoryData.weather || {};

  const [acres, setAcres] = useState(1.5);
  const [checkedTasks, setCheckedTasks] = useState({ 0: true });

  const econ = useMemo(() => {
    const key = Object.keys(CROP_ECONOMICS).find((k) => cropName.toLowerCase().includes(k.split(' ')[0].toLowerCase())) || 'Rice (Paddy)';
    const base = CROP_ECONOMICS[key];
    const eff = soil.fertilizer_efficiency_score || 75;
    // Soil-calibrated input savings (trimming redundant DAP/Urea when soil P/K is medium/high or optimizing pH)
    const savingPerAcre = soil.phosphorus_status === 'High' ? 2400 : eff < 75 ? 1850 : 1400;
    const grossRevenue = Math.round(base.yieldPerAcre * base.pricePerUnit * acres);
    const totalCost = Math.round(Math.max(5000, (base.costPerAcre - savingPerAcre) * acres));
    const netProfit = grossRevenue - totalCost;
    const totalSavings = Math.round(savingPerAcre * acres);
    const totalYield = +(base.yieldPerAcre * acres).toFixed(1);

    return { ...base, grossRevenue, totalCost, netProfit, totalSavings, totalYield };
  }, [cropName, soil, acres]);

  const tasks = useMemo(() => {
    const ph = soil.ph ?? 6.8;
    const wind = weather.wind_speed ?? 4.5;
    const rain = weather.precipitation_mm ?? 0;
    const spraySafe = rain < 1 && wind < 14;

    if (lang === 'ta') {
      return [
        {
          day: 'இன்று',
          title: spraySafe
            ? `மருந்து தெளிக்க உகந்த நேரம் (காற்று ${wind} கிமீ/மணி, மழை இல்லை)`
            : 'மழை/காற்று காரணமாக தெளிப்பை ஒத்திவைக்கவும்',
          tag: spraySafe ? 'பாதுகாப்பானது' : 'கவனம்'
        },
        {
          day: 'நாள் 2–3',
          title: ph < 6.3
            ? 'அமில மண் சீரமைப்பு: டோலமைட் சுண்ணாம்பு + பாறை பாஸ்பேட் இடவும்'
            : ph > 7.7
            ? 'கார மண் சீரமைப்பு: ஜிப்சம் + வேப்பம்பூசிய யூரியா இடவும்'
            : 'TNAU பரிந்துரைத்த சமச்சீர் NPK மேலுரம் இடவும்',
          tag: 'மண்வளம்'
        },
        {
          day: 'நாள் 5–7',
          title: `${tCrop(cropName, 'ta')} இலைகள் மற்றும் வேர்ப்பகுதியில் பூச்சி கண்காணிப்பு`,
          tag: 'கள ஆய்வு'
        }
      ];
    }

    return [
      {
        day: 'Today',
        title: spraySafe
          ? `Safe Foliar Spray Window (Wind ${wind} km/h, dry canopy)`
          : 'Delay foliar spray — rain/wind drift risk detected',
        tag: spraySafe ? 'Optimal' : 'Caution'
      },
      {
        day: 'Day 2–3',
        title: ph < 6.3
          ? 'Acid Soil Calibration: Apply Dolomite Lime + Rock Phosphate'
          : ph > 7.7
          ? 'Alkaline Calibration: Apply Gypsum + Neem-Coated Urea'
          : 'Apply TNAU stage-specific NPK + biofertilizer dosage',
        tag: 'Nutrition'
      },
      {
        day: 'Day 5–7',
        title: `Scout lower leaf axils & moisture in ${cropName} stand`,
        tag: 'Field Audit'
      }
    ];
  }, [soil.ph, weather.wind_speed, weather.precipitation_mm, cropName, lang]);

  const toggleTask = (idx) => {
    setCheckedTasks((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-base">
              {lang === 'ta' ? 'விவசாயி லாபக் கணிப்பான் & 7-நாள் களத் திட்டம்' : 'Farmer ROI Calculator & 7-Day Field Action Plan'}
            </h3>
            <p className="text-xs text-slate-500">
              {lang === 'ta'
                ? 'மண்வளம் மற்றும் நேரடி வானிலை அடிப்படையிலான செலவு சேமிப்பு & லாப மதிப்பீடு'
                : 'Soil-calibrated input savings, live acreage profit projection & weather-synced weekly tasks'}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
          {lang === 'ta' ? `உர சேமிப்பு: ₹${econ.totalSavings.toLocaleString('en-IN')}` : `Soil Input Savings: ₹${econ.totalSavings.toLocaleString('en-IN')}`}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Interactive Acreage Profit Simulator */}
        <div className="lg:col-span-6 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 uppercase tracking-wider">
              {lang === 'ta' ? 'சாகுபடி பரப்பளவு (ஏக்கர்)' : 'Cultivated Land Area'}
            </span>
            <span className="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white font-mono font-bold">
              {acres} {lang === 'ta' ? 'ஏக்கர்' : 'Acres'}
            </span>
          </div>

          <input
            type="range"
            min="0.5"
            max="10"
            step="0.5"
            value={acres}
            onChange={(e) => setAcres(parseFloat(e.target.value))}
            className="w-full accent-emerald-600 cursor-pointer"
          />

          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-white border border-slate-200/80">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">
                {lang === 'ta' ? 'மகசூல்' : 'Est. Yield'}
              </span>
              <span className="text-sm font-black text-slate-900 mt-0.5 block">
                {econ.totalYield.toLocaleString('en-IN')} {econ.unit}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-white border border-slate-200/80">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">
                {lang === 'ta' ? 'சாகுபடி செலவு' : 'Input Cost'}
              </span>
              <span className="text-sm font-black text-slate-800 mt-0.5 block">
                ₹{econ.totalCost.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <span className="text-[10px] font-bold uppercase text-emerald-800 flex items-center gap-0.5">
                <IndianRupee className="w-3 h-3" />
                {lang === 'ta' ? 'நிகர லாபம்' : 'Net Profit'}
              </span>
              <span className="text-sm font-black text-emerald-700 mt-0.5 block">
                ₹{econ.netProfit.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>

        {/* Right: 7-Day Weather-Aware Action Checklist */}
        <div className="lg:col-span-6 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
            <CalendarCheck className="w-4 h-4 text-emerald-600" />
            <span>{lang === 'ta' ? '7-நாள் களப் பணி அட்டவணை' : '7-Day Weather-Synced Checklist'}</span>
          </div>

          <div className="space-y-2">
            {tasks.map((task, idx) => {
              const done = Boolean(checkedTasks[idx]);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => toggleTask(idx)}
                  className={`w-full text-left p-2.5 rounded-xl border transition-all flex items-start gap-2.5 text-xs cursor-pointer ${
                    done
                      ? 'bg-emerald-50/70 border-emerald-200 text-slate-600'
                      : 'bg-white border-slate-200 hover:border-emerald-300 text-slate-800'
                  }`}
                >
                  {done ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[10px] uppercase text-emerald-800">{task.day}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                        {task.tag}
                      </span>
                    </div>
                    <p className={`mt-0.5 leading-snug ${done ? 'line-through text-slate-400' : 'font-medium'}`}>
                      {task.title}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
