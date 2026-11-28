import React, { useState, useEffect } from 'react';
import { CorporateLead, CorporateShowcase } from '../types';
import { fetchSalesMessage } from '../api';
import {
  X,
  Radar,
  Copy,
  Check,
  ShieldCheck,
  Lock,
  MessageSquare,
  Sparkles,
  Info,
} from 'lucide-react';

interface CorporateActionDrawerProps {
  lead: CorporateLead | null;
  productDescription: string;
  showcase: CorporateShowcase;
  onClose: () => void;
}

export const CorporateActionDrawer: React.FC<CorporateActionDrawerProps> = ({
  lead,
  productDescription,
  showcase,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'message' | 'showcase'>('message');
  const [loading, setLoading] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (lead) {
      setLoading(true);
      setCopied(false);
      setActiveTab('message');
      fetchSalesMessage(lead.id, productDescription)
        .then((res) => {
          setSubject(res.subject);
          setMessage(res.message);
        })
        .catch((err) => console.error('Satış mesajı alınamadı:', err))
        .finally(() => setLoading(false));
    }
  }, [lead, productDescription]);

  if (!lead) return null;

  const handleCopy = () => {
    const fullText = `Konu: ${subject}\n\n${message}`;
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/80 backdrop-blur-sm flex justify-end animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-slate-900 border-l border-slate-800 h-full p-6 flex flex-col shadow-2xl relative">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Radar className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">{lead.company_name}</h3>
              <p className="text-xs text-slate-400">Satış Mesajı & Kurumsal Vitrin</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Butonları */}
        <div className="flex space-x-2 border-b border-slate-800 py-3">
          <button
            onClick={() => setActiveTab('message')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'message'
                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Kişiselleştirilmiş Satış Mesajı</span>
          </button>

          <button
            onClick={() => setActiveTab('showcase')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'showcase'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Kurumsal Vitrin Önizle</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4">
          {activeTab === 'message' && (
            <>
              {loading ? (
                <div className="flex flex-col items-center justify-center py-16 space-y-3">
                  <div className="h-8 w-8 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
                  <p className="text-xs text-slate-400">Kurumsal sinyale dayalı mesaj hazırlanıyor...</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Sinyal Kutusu */}
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-blue-400 flex items-center space-x-1">
                        <Sparkles className="h-3 w-3" />
                        <span>Kullanılan Açık Veri Sinyali</span>
                      </span>
                      <span className="text-slate-500">{lead.signal_type}</span>
                    </div>
                    <p className="text-xs text-slate-300 font-medium">{lead.signal_summary}</p>
                    <div className="pt-1 text-[11px] text-slate-400 flex items-center space-x-1">
                      <span className="text-slate-500">Hedef Karar Verici:</span>
                      <strong className="text-slate-300">{lead.contact_role_target}</strong>
                    </div>
                  </div>

                  {/* Düzenlenebilir Konu Satırı */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                      E-Posta / LinkedIn Başlığı
                    </label>
                    <input
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full text-xs font-semibold bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  {/* Düzenlenebilir Mesaj Gövdesi */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Mesaj Taslağı (Düzenlenebilir)
                      </label>
                      <span className="text-[10px] text-slate-500">İstediğiniz gibi özelleştirin</span>
                    </div>
                    <textarea
                      rows={9}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full text-xs bg-slate-950 border border-slate-700 rounded-lg p-3 text-slate-200 focus:outline-none focus:border-blue-500 leading-relaxed font-sans resize-none"
                    />
                  </div>

                  {/* Güven Notu */}
                  <div className="p-2.5 rounded-lg bg-blue-500/5 border border-blue-500/20 text-[11px] text-blue-300 flex items-center space-x-2">
                    <Info className="h-3.5 w-3.5 flex-shrink-0" />
                    <span>Pist mesajı siz onaylamadan otomatik göndermez. Kopyalayıp dilediğiniz kanaldan iletebilirsiniz.</span>
                  </div>
                </div>
              )}
            </>
          )}

          {activeTab === 'showcase' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center space-x-1.5">
                    <ShieldCheck className="h-4 w-4" />
                    <span>{showcase.hygiene_badge}</span>
                  </span>
                  <span className="text-xs text-slate-400 flex items-center space-x-1">
                    <Lock className="h-3 w-3 text-slate-500" />
                    <span>Hassas nakit ömrü gizlendi</span>
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed pt-1">
                  {showcase.operational_continuity_note}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                    <span className="text-[10px] font-bold uppercase text-slate-400">Yasal & Vergisel Disiplin</span>
                    <p className="text-xs font-semibold text-emerald-400 mt-1 flex items-center space-x-1.5">
                      <Check className="h-3.5 w-3.5" />
                      <span>Düzenli SGK ve Vergi Ödemeleri</span>
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                    <span className="text-[10px] font-bold uppercase text-slate-400">Nakit Döngüsü</span>
                    <p className="text-xs font-semibold text-slate-200 mt-1">
                      {showcase.revenue_trend_label}
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 text-[11px] text-slate-400">
                  {showcase.hidden_sensitive_note}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Butonları */}
        <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
          >
            Kapat
          </button>

          <button
            onClick={handleCopy}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-500 hover:bg-blue-400 text-slate-950 transition-all shadow-md active:scale-95"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Mesaj Kopyalandı!' : 'Mesajı Kopyala'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
