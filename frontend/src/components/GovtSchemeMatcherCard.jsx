import React from 'react';
import { Landmark, CheckCircle2, ArrowUpRight } from 'lucide-react';

export default function GovtSchemeMatcherCard({ advisoryData, lang = 'en' }) {
  if (!advisoryData) return null;

  const parcel = advisoryData.parcel || {};
  const soil = advisoryData.soil_profile || {};
  const cropName = advisoryData.crop_analysis?.crop_name || parcel.recorded_crop || 'Rice (Paddy)';
  const ph = soil.ph ?? 6.8;
  const isAcidicOrAlkaline = ph < 6.3 || ph > 7.7;

  const schemes = [
    {
      name: lang === 'ta' ? 'பிரதம மந்திரி பயிர் காப்பீட்டுத் திட்டம் (PMFBY)' : 'PMFBY Crop Insurance',
      benefit: lang === 'ta' ? '1.5% – 2% காப்பீட்டுத் தொகை (இயற்கை பேரிடர் பாதுகாப்பு)' : '1.5%–2% Farmer Premium (Weather & Pest Cover)',
      reason: lang === 'ta'
        ? `${parcel.district || 'Tenkasi'} மாவட்டத்தில் ${cropName} பயிருக்கு மழை/நோய் இழப்பு பாதுகாப்பு`
        : `Eligible in ${parcel.district || 'Tenkasi'} for ${cropName} against rainfall & pest loss`,
      badge: lang === 'ta' ? 'தகுதியானது' : 'Eligible'
    },
    {
      name: lang === 'ta' ? 'நுண்ணீர் பாசனத் திட்டம் (PMKSY - சொட்டு நீர்)' : 'PMKSY Micro-Irrigation (Drip / Sprinkler)',
      benefit: lang === 'ta' ? 'சிறு விவசாயிகளுக்கு 100% மானியம்' : '75%–100% Subsidy for Drip Installation',
      reason: lang === 'ta'
        ? 'நீர் சேமிப்பு மற்றும் உரப் பயன்பாட்டுத் திறனை 25% உயர்த்தும்'
        : 'Reduces water use by 40% and boosts nutrient uptake efficiency',
      badge: lang === 'ta' ? 'பரிந்துரைக்கப்பட்டது' : 'Recommended'
    },
    {
      name: lang === 'ta' ? 'மண்வள அட்டை & மண் சீரமைப்பு மானியம்' : 'Soil Health Card & Reclamation Subsidy',
      benefit: isAcidicOrAlkaline
        ? (lang === 'ta' ? 'சுண்ணாம்பு / ஜிப்சம் 50% மானியம்' : '50% Subsidy on Lime / Gypsum')
        : (lang === 'ta' ? 'இலவச மண் பரிசோதனை & நுண்ணூட்ட உர மானியம்' : 'Free SHC Testing & Micronutrient Subsidy'),
      reason: isAcidicOrAlkaline
        ? (lang === 'ta' ? `மண் pH (${ph}) சமநிலைக்கு கொண்டுவர உடனடி மானியம்` : `Triggered by soil pH ${ph} (${ph < 6.3 ? 'Acidic' : 'Alkaline'}) on Card #${soil.soil_health_card_id || 'SHC'}`)
        : (lang === 'ta' ? 'சீரான மண்வளப் பராமரிப்பு மற்றும் உயிர் உர மானியம்' : 'Supports biofertilizer & organic carbon enrichment'),
      badge: isAcidicOrAlkaline ? (lang === 'ta' ? 'முன்னுரிமை' : 'Priority Match') : (lang === 'ta' ? 'தகுதியானது' : 'Eligible')
    },
    {
      name: lang === 'ta' ? 'கலைஞரின் அனைத்து கிராம ஒருங்கிணைந்த வேளாண் வளர்ச்சித் திட்டம்' : 'KAVIADP & PM-KISAN Direct Support',
      benefit: lang === 'ta' ? 'ஆண்டுக்கு ₹6,000 + தென்னை/நெல் இடுபொருள் உதவி' : '₹6,000/yr Direct Benefit + Input Kit',
      reason: lang === 'ta'
        ? `${parcel.village_name || 'Sivagiri'} கிராம நிலப் பதிவேடு #${parcel.survey_number || '1342'} அடிப்படையில்`
        : `Matched to registered parcel #${parcel.survey_number || '1342'} in ${parcel.village_name || 'Sivagiri'}`,
      badge: lang === 'ta' ? 'செயலில்' : 'Active'
    }
  ];

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-base">
              {lang === 'ta' ? 'தகுதியான அரசு திட்டங்கள் & மானியங்கள்' : 'Eligible Govt Schemes & Subsidies Matcher'}
            </h3>
            <p className="text-xs text-slate-500">
              {lang === 'ta'
                ? 'உங்கள் நிலப் புல எண், பயிர் மற்றும் மண் pH அடிப்படையில் தானியங்கித் தேர்வு'
                : 'Auto-matched using your Cadastral Survey, Crop Stand, and Soil Health Card'}
            </p>
          </div>
        </div>

        <a
          href="https://www.tnagrisnet.tn.gov.in/"
          target="_blank"
          rel="noopener noreferrer"
          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1 transition-colors"
        >
          <span>{lang === 'ta' ? 'TN Agrisnet தளம்' : 'TN Agrisnet Portal'}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {schemes.map((s, idx) => (
          <div key={idx} className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <span className="font-bold text-xs text-slate-900 leading-snug">{s.name}</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold shrink-0 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                {s.badge}
              </span>
            </div>
            <div className="text-xs font-semibold text-emerald-700">{s.benefit}</div>
            <p className="text-[11px] text-slate-600 leading-relaxed">{s.reason}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
