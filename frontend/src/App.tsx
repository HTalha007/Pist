import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { DiagnosisSection } from './components/DiagnosisSection';
import { MoneyMapSection } from './components/MoneyMapSection';
import { SupportActionDrawer } from './components/SupportActionDrawer';
import { CorporateActionDrawer } from './components/CorporateActionDrawer';
import { InvestorSummaryModal } from './components/InvestorSummaryModal';
import { AuditTrailDrawer } from './components/AuditTrailDrawer';

import {
  AnalyzeResponse,
  AuditTrail,
  SupportItem,
  CorporateLead,
} from './types';
import { fetchDemoCsv, analyzeStatement, simulateScenario } from './api';

export const App: React.FC = () => {
  // Giriş durumları
  const [csvText, setCsvText] = useState<string>('');
  const [productDescription, setProductDescription] = useState<string>(
    'B2B e-ticaret ve perakende şirketleri için müşteri deneyimi ve sipariş takibini otomatikleştiren yapay zekâ sesli/yazılı asistanı geliştiriyoruz.'
  );
  const [expectedReceivableAmount, setExpectedReceivableAmount] = useState<number>(0);
  const [expectedReceivableDate, setExpectedReceivableDate] = useState<string>('');
  const [extraCash, setExtraCash] = useState<number>(0);

  // Analiz ve Simülasyon
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isLoadingDemo, setIsLoadingDemo] = useState<boolean>(false);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<AnalyzeResponse | null>(null);

  // Kur Şoku Şalteri (Yalnızca 3 Konum)
  const [fxScenario, setFxScenario] = useState<'normal' | 'inflation' | 'usd_plus_25'>('normal');

  // Drawer & Modal Durumları
  const [activeAuditTrail, setActiveAuditTrail] = useState<AuditTrail | null>(null);
  const [selectedSupport, setSelectedSupport] = useState<SupportItem | null>(null);
  const [selectedCorporate, setSelectedCorporate] = useState<CorporateLead | null>(null);
  const [showInvestorModal, setShowInvestorModal] = useState<boolean>(false);

  // Örnek Demo Ekstre Yükleme
  const handleLoadDemo = async () => {
    try {
      setIsLoadingDemo(true);
      const demo = await fetchDemoCsv();
      setCsvText(demo.csv_text);
      setProductDescription(demo.product_description);
      setExpectedReceivableAmount(demo.expected_receivable_amount);
      setExpectedReceivableDate(demo.expected_receivable_date || '');
      setExtraCash(demo.extra_cash);

      setIsAnalyzing(true);
      const res = await analyzeStatement({
        csv_text: demo.csv_text,
        product_description: demo.product_description,
        expected_receivable_amount: demo.expected_receivable_amount,
        expected_receivable_date: demo.expected_receivable_date,
        extra_cash: demo.extra_cash,
      });
      setAnalysisResult(res);
      setFxScenario('normal');
    } catch (err: any) {
      console.error('Demo yükleme hatası:', err);
      alert('Demo veri yüklenemedi: ' + (err.message || 'Bilinmeyen hata'));
    } finally {
      setIsLoadingDemo(false);
      setIsAnalyzing(false);
    }
  };

  // Analiz Tetikleme
  const handleAnalyze = async () => {
    if (!csvText.trim()) return;
    try {
      setIsAnalyzing(true);
      const res = await analyzeStatement({
        csv_text: csvText,
        product_description: productDescription,
        expected_receivable_amount: expectedReceivableAmount,
        expected_receivable_date: expectedReceivableDate || null,
        extra_cash: extraCash,
      });
      setAnalysisResult(res);
      setFxScenario('normal');
    } catch (err: any) {
      console.error('Analiz hatası:', err);
      alert('Analiz yapılamadı: ' + (err.message || 'Bilinmeyen hata'));
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Kur Şoku Şalteri Değiştiğinde Canlı Simülasyon
  const handleFxChange = async (scenario: 'normal' | 'inflation' | 'usd_plus_25') => {
    setFxScenario(scenario);
    if (!analysisResult) return;
    try {
      setIsSimulating(true);
      const res = await simulateScenario({
        transactions: analysisResult.transactions,
        current_balance: analysisResult.metrics.current_balance,
        expected_receivable_amount: expectedReceivableAmount,
        expected_receivable_date: expectedReceivableDate || null,
        extra_cash: extraCash,
        fx_scenario: scenario,
      });
      setAnalysisResult(res);
    } catch (err: any) {
      console.error('Simülasyon hatası:', err);
    } finally {
      setIsSimulating(false);
    }
  };

  // Sayfa açılışında demo ekstreyi hazır getir
  useEffect(() => {
    handleLoadDemo();
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-white">
      {/* Üst Bar (Header) */}
      <Navbar
        onLoadDemo={handleLoadDemo}
        isLoadingDemo={isLoadingDemo}
        onOpenInvestorSummary={() => setShowInvestorModal(true)}
        hasAnalyzed={!!analysisResult}
      />

      {/* Ana Akış (3 Adımlı Sade Tasarım) */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* ADIM 1: TEŞHİS (Giriş + Teşhis Kartları + Kur Şoku Şalteri + 180 Günlük Projeksiyon) */}
        <DiagnosisSection
          csvText={csvText}
          setCsvText={setCsvText}
          productDescription={productDescription}
          setProductDescription={setProductDescription}
          expectedReceivableAmount={expectedReceivableAmount}
          setExpectedReceivableAmount={setExpectedReceivableAmount}
          expectedReceivableDate={expectedReceivableDate}
          setExpectedReceivableDate={setExpectedReceivableDate}
          extraCash={extraCash}
          setExtraCash={setExtraCash}
          onAnalyze={handleAnalyze}
          isAnalyzing={isAnalyzing}
          onLoadDemo={handleLoadDemo}
          metrics={analysisResult ? analysisResult.metrics : null}
          auditTrails={analysisResult ? analysisResult.audit_trails : null}
          projectionSeries={analysisResult ? analysisResult.projection_series : []}
          fxScenario={fxScenario}
          onFxChange={handleFxChange}
          isSimulating={isSimulating}
          onOpenAuditTrail={(trail) => setActiveAuditTrail(trail)}
        />

        {/* ADIM 2: PARA HARİTASI (2 Kolon: Destekler & Müşteriler) */}
        {analysisResult && (
          <div className="animate-in fade-in duration-300">
            <MoneyMapSection
              moneyMap={analysisResult.money_map}
              onSelectSupport={(item) => setSelectedSupport(item)}
              onSelectCorporate={(lead) => setSelectedCorporate(lead)}
            />
          </div>
        )}
      </main>

      {/* ADIM 3: AKSİYON MODAL / ÇEKMECELERİ */}
      {/* Destek Başvuru Dosyası Çekmecesi (Zorunlu KVKK Checkbox Dahil) */}
      <SupportActionDrawer
        item={selectedSupport}
        productDescription={productDescription}
        metrics={analysisResult ? analysisResult.metrics : null}
        onClose={() => setSelectedSupport(null)}
      />

      {/* Kurumsal Müşteri Satış Mesajı & Kurumsal Vitrin Çekmecesi (Ham Runway Gizli) */}
      {analysisResult && (
        <CorporateActionDrawer
          lead={selectedCorporate}
          productDescription={productDescription}
          showcase={analysisResult.corporate_showcase}
          onClose={() => setSelectedCorporate(null)}
        />
      )}

      {/* ARKA KAPI SİLAHI: Yatırımcı Özeti & Zor Sorular Modalı */}
      {analysisResult && (
        <InvestorSummaryModal
          summary={showInvestorModal ? analysisResult.investor_summary : null}
          onClose={() => setShowInvestorModal(false)}
        />
      )}

      {/* Hesaplama İzi (Audit Trail) Drawer */}
      <AuditTrailDrawer
        trail={activeAuditTrail}
        onClose={() => setActiveAuditTrail(null)}
      />

      {/* Footer */}
      <footer className="border-t border-slate-900 py-6 text-center text-xs text-slate-500">
        Pist (Para Haritası) — Fountain Hackathon 2026 Growth Projesi. Sıfır Veritabanı, %100 Deterministik Finans Motoru.
      </footer>
    </div>
  );
};
export default App;
