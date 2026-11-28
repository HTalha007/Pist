import React from 'react';
import { MoneyMap, SupportItem, CorporateLead } from '../types';
import { Landmark, Radar, Clock, ArrowRight } from 'lucide-react';

interface MoneyMapSectionProps {
  moneyMap: MoneyMap;
  onSelectSupport: (item: SupportItem) => void;
  onSelectCorporate: (lead: CorporateLead) => void;
}

export const MoneyMapSection: React.FC<MoneyMapSectionProps> = ({
  moneyMap,
  onSelectSupport,
  onSelectCorporate,
}) => {
  const isSupportsPriority = moneyMap.priority_side === 'supports';

  return (
    <section className="space-y-4">
      {/* Adım Başlığı & Runway'e Göre Sıralama Gerekçesi */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg backdrop-blur-sm space-y-2.5">
        <div className="flex items-center space-x-2">
          <span className="flex items-center justify-center h-6 w-6 rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-xs border border-emerald-500/30">
            2
          </span>
          <h2 className="text-base font-bold text-white tracking-wide">
            PARA HARİTASI — Destekler & Müşteriler (Runway Öncelikli)
          </h2>
        </div>

        {/* Dinamik Stratejik Gerekçe Bandı */}
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 leading-relaxed font-medium flex items-start space-x-2.5">
          <Clock className="h-4 w-4 text-emerald-400 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-emerald-300">Stratejik Sıralama: </span>
            {moneyMap.ranking_reason}
          </div>
        </div>
      </div>

      {/* 2 Kolonlu Para Haritası */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* SOL KOLON — DESTEKLER & KREDİLER */}
        <div
          className={`rounded-2xl p-5 border transition-all space-y-4 flex flex-col justify-between ${
            isSupportsPriority
              ? 'bg-slate-900/90 border-emerald-500/40 shadow-lg ring-1 ring-emerald-500/20'
              : 'bg-slate-900/70 border-slate-800'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
                  <Landmark className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Destekler (Kredi, Hibe & İstisna)</h3>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  isSupportsPriority
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                {isSupportsPriority ? 'Öncelik 1: Açığa Yetişen Kaynaklar' : 'Kaldıraç Kaynakları'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Onaylanma süresi kısa olan köprü finansmanı ve karşılıksız Ar-Ge hibe programları
            </p>
          </div>

          {/* Destek Kartları */}
          <div className="space-y-3">
            {moneyMap.supports.map((item) => (
              <div
                key={item.id}
                onClick={() => onSelectSupport(item)}
                className="bg-slate-950/70 border border-slate-800 hover:border-emerald-500/50 rounded-xl p-3.5 space-y-2 cursor-pointer transition-all hover:scale-[1.01] active:scale-[0.99] group"
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-xs font-bold text-white group-hover:text-emerald-300 transition-colors">
                    {item.name}
                  </h4>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded border whitespace-nowrap ${
                      item.fit_badge_color === 'emerald'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : item.fit_badge_color === 'amber'
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        : 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                    }`}
                  >
                    {item.urgency_fit}
                  </span>
                </div>

                <p className="text-[11px] text-slate-400 leading-normal">{item.description}</p>

                <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 text-[11px]">
                  <div className="flex items-center space-x-2 text-slate-400">
                    <span className="font-semibold text-slate-300">{item.amount_label}</span>
                    <span>·</span>
                    <span>{item.timeline}</span>
                  </div>
                  <span className="text-emerald-400 font-semibold group-hover:underline flex items-center space-x-1 text-[11px]">
                    <span>Başvuru Dosyasını Hazırla</span>
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* SAĞ KOLON — MÜŞTERİLER (AÇIK VERİ RADARI) */}
        <div
          className={`rounded-2xl p-5 border transition-all space-y-4 flex flex-col justify-between ${
            !isSupportsPriority
              ? 'bg-slate-900/90 border-emerald-500/40 shadow-lg ring-1 ring-emerald-500/20'
              : 'bg-slate-900/70 border-slate-800'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 rounded-lg bg-blue-500/20 text-blue-400">
                  <Radar className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Müşteriler (Açık Veri Radarı)</h3>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  !isSupportsPriority
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                {!isSupportsPriority ? 'Öncelik 1: Büyüme Odağı' : 'Bugünden Paralel Başlat (~4-6 ay)'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              İş ilanı, faaliyet raporu ve KAP sinyallerine göre ürününüze doğrudan bütçe ayıran kurumsallar
            </p>
          </div>

          {/* Kurumsal Müşteri Kartları */}
          <div className="space-y-3">
            {moneyMap.corporates.map((lead) => (
              <div
                key={lead.id}
                onClick={() => onSelectCorporate(lead)}
                className="bg-slate-950/70 border border-slate-800 hover:border-blue-500/50 rounded-xl p-3.5 space-y-2 cursor-pointer transition-all hover:scale-[1.01] active:scale-[0.99] group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-white group-hover:text-blue-300 transition-colors">
                      {lead.company_name}
                    </h4>
                    <span className="text-[10px] text-slate-400">{lead.industry}</span>
                  </div>
                  <span className="text-[10px] font-semibold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded whitespace-nowrap">
                    {lead.signal_type}
                  </span>
                </div>

                <div className="p-2 rounded bg-slate-900 border border-slate-800 text-[11px] text-slate-300">
                  <span className="text-slate-500 font-semibold">Açık Veri Sinyali: </span>
                  {lead.signal_summary}
                </div>

                <p className="text-[11px] text-slate-400 leading-normal">{lead.match_reason}</p>

                <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 text-[11px]">
                  <span className="text-slate-400 font-medium">Satış Döngüsü: {lead.sales_cycle_estimate}</span>
                  <span className="text-blue-400 font-semibold group-hover:underline flex items-center space-x-1 text-[11px]">
                    <span>Satış Mesajı & Vitrin Hazırla</span>
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* İnce Şeffaf Bilgi Notu */}
      <p className="text-[11px] text-slate-500 text-center">
        Demoda kurumsal sinyaller açık kaynaklardan (iş ilanı, faaliyet raporu, KAP) elle derlenmiştir; destek eşleşmeleri ön uygunluk niteliğindedir.
      </p>
    </section>
  );
};
