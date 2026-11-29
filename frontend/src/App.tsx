import React, { useState, useEffect } from 'react';
import { SidebarLayout, NavView } from './components/ui';
import { DiagnosisSection } from './components/DiagnosisSection';
import { MoneyMapSection } from './components/MoneyMapSection';
import { SupportActionDrawer } from './components/SupportActionDrawer';
import { CorporateActionDrawer } from './components/CorporateActionDrawer';
import { InvestorSummaryModal } from './components/InvestorSummaryModal';
import { AuditTrailDrawer } from './components/AuditTrailDrawer';
import { CorporateEvaluatorModal, decodeShowcaseFromHash } from './components/CorporateEvaluatorModal';
import { StartupDirectorySection } from './components/StartupDirectorySection';

import {
  AnalyzeResponse,
  AuditTrail,
  SupportItem,
  CorporateLead,
  CorporateShowcase,
  ScenarioType,
  Transaction,
} from './types';
import { fetchDemoCsv, analyzeStatement, simulateScenario } from './api';

export const App: React.FC = () => {
  const [activeView, setActiveView] = useState<NavView>('cockpit');

  // Giriş durumları
  const [csvText, setCsvText] = useState<string>('');
  const [productDescription, setProductDescription] = useState<string>(
    'B2B e-ticaret ve perakende şirketleri için müşteri deneyimi ve sipariş takibini otomatikleştiren yapay zekâ sesli/yazılı asistanı geliştiriyoruz.'
  );
  const [expectedReceivableAmount, setExpectedReceivableAmount] = useState<number>(0);
  const [expectedReceivableDate, setExpectedReceivableDate] = useState<string>('');
  const [extraCash, setExtraCash] = useState<number>(0);
  const [companyTitle, setCompanyTitle] = useState<string>('');
  const [taxIdVkn, setTaxIdVkn] = useState<string>('');
  const [includeRunwayBand, setIncludeRunwayBand] = useState<boolean>(false);

  // Analiz ve Çoklu Senaryo Simülasyonu
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isLoadingDemo, setIsLoadingDemo] = useState<boolean>(false);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [appError, setAppError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalyzeResponse | null>(null);
  const [activeScenarios, setActiveScenarios] = useState<ScenarioType[]>(['normal']);

  // Drawer & Modal Durumları
  const [activeAuditTrail, setActiveAuditTrail] = useState<AuditTrail | null>(null);
  const [selectedSupport, setSelectedSupport] = useState<SupportItem | null>(null);
  const [selectedCorporate, setSelectedCorporate] = useState<CorporateLead | null>(null);
  const [initialHashShowcase, setInitialHashShowcase] = useState<CorporateShowcase | null>(null);

  const handleLoadDemo = async () => {
    try {
      setAppError(null);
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
        company_title: companyTitle || null,
        tax_id_vkn: taxIdVkn || null,
        include_runway_band: includeRunwayBand,
      });
      setAnalysisResult(res);
      setActiveScenarios(['normal']);
    } catch (err: any) {
      setAppError(err?.message || 'Örnek ekstre yüklenirken bir sorun oluştu.');
    } finally {
      setIsLoadingDemo(false);
      setIsAnalyzing(false);
    }
  };

  const handleAnalyze = async () => {
    if (!csvText.trim()) return;
    try {
      setAppError(null);
      setIsAnalyzing(true);
      const res = await analyzeStatement({
        csv_text: csvText,
        product_description: productDescription,
        expected_receivable_amount: expectedReceivableAmount,
        expected_receivable_date: expectedReceivableDate || null,
        extra_cash: extraCash,
        company_title: companyTitle || null,
        tax_id_vkn: taxIdVkn || null,
        include_runway_band: includeRunwayBand,
      });
      setAnalysisResult(res);
      setActiveScenarios(['normal']);
    } catch (err: any) {
      setAppError(err?.message || 'Ekstre analiz edilirken bir sorun oluştu.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const runSimWith = async (txns: Transaction[], scenarios: ScenarioType[]) => {
    try {
      setAppError(null);
      setIsSimulating(true);
      const res = await simulateScenario({
        transactions: txns,
        current_balance: analysisResult ? analysisResult.metrics.current_balance : 0,
        expected_receivable_amount: expectedReceivableAmount,
        expected_receivable_date: expectedReceivableDate || null,
        extra_cash: extraCash,
        scenario: scenarios,
        company_title: companyTitle || null,
        tax_id_vkn: taxIdVkn || null,
        include_runway_band: includeRunwayBand,
      });
      setAnalysisResult(res);
    } catch {
      setAppError('Senaryo simülasyonu güncellenirken bir sorun oluştu.');
    } finally {
      setIsSimulating(false);
    }
  };

  const handleToggleScenario = async (sc: ScenarioType) => {
    let next: ScenarioType[];
    if (sc === 'normal') {
      next = ['normal'];
    } else {
      const withoutNormal = activeScenarios.filter((s) => s !== 'normal');
      if (withoutNormal.includes(sc)) {
        next = withoutNormal.filter((s) => s !== sc);
      } else {
        next = [...withoutNormal, sc];
      }
      if (next.length === 0) next = ['normal'];
    }
    setActiveScenarios(next);
    if (analysisResult) {
      await runSimWith(analysisResult.transactions, next);
    }
  };

  const handleUpdateTransaction = async (id: string, patch: Partial<Transaction>) => {
    if (!analysisResult) return;
    const updatedTxns = analysisResult.transactions.map((t) =>
      t.id === id ? { ...t, ...patch } : t
    );
    await runSimWith(updatedTxns, activeScenarios);
  };

  const handleJumpToUpload = () => {
    setActiveView('cockpit');
    setTimeout(() => {
      document.getElementById('pist-upload-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  useEffect(() => {
    if (window.location.hash && window.location.hash.startsWith('#showcase=')) {
      const parsed = decodeShowcaseFromHash(window.location.hash);
      if (parsed) {
        setInitialHashShowcase(parsed);
        setActiveView('corporate-eval');
      }
    }
    handleLoadDemo();
  }, []);

  const moneyMapCount = analysisResult
    ? analysisResult.money_map.supports.length + analysisResult.money_map.corporates.length
    : 0;

  return (
    <SidebarLayout
      activeView={activeView}
      onSelectView={setActiveView}
      moneyMapCount={moneyMapCount}
      hasAnalyzed={!!analysisResult}
      isLoadingDemo={isLoadingDemo}
      onLoadDemo={handleLoadDemo}
      onJumpToUpload={handleJumpToUpload}
    >
      {appError && (
        <div
          role="alert"
          className="mb-4 px-3.5 py-2.5 flex items-center justify-between gap-3 text-[12px]"
          style={{
            backgroundColor: 'var(--pill-negative-bg)',
            color: 'var(--pill-negative-text)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-control)',
          }}
        >
          <span>{appError}</span>
          <button
            type="button"
            onClick={() => setAppError(null)}
            className="text-[11px] font-medium hover:underline flex-shrink-0"
          >
            Kapat
          </button>
        </div>
      )}

      {activeView === 'cockpit' && (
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
          companyTitle={companyTitle}
          setCompanyTitle={setCompanyTitle}
          taxIdVkn={taxIdVkn}
          setTaxIdVkn={setTaxIdVkn}
          includeRunwayBand={includeRunwayBand}
          setIncludeRunwayBand={setIncludeRunwayBand}
          onAnalyze={handleAnalyze}
          isAnalyzing={isAnalyzing}
          onLoadDemo={handleLoadDemo}
          transactions={analysisResult ? analysisResult.transactions : []}
          onUpdateTransaction={handleUpdateTransaction}
          metrics={analysisResult ? analysisResult.metrics : null}
          auditTrails={analysisResult ? analysisResult.audit_trails : null}
          projectionSeries={analysisResult ? analysisResult.projection_series : []}
          activeScenarios={activeScenarios}
          onToggleScenario={handleToggleScenario}
          isSimulating={isSimulating}
          onOpenAuditTrail={(trail) => setActiveAuditTrail(trail)}
          onGoToMoneyMap={() => setActiveView('money-map')}
        />
      )}

      {activeView === 'money-map' && (
        <MoneyMapSection
          moneyMap={analysisResult ? analysisResult.money_map : null}
          metrics={analysisResult ? analysisResult.metrics : null}
          onSelectSupport={(item) => setSelectedSupport(item)}
          onSelectCorporate={(lead) => setSelectedCorporate(lead)}
          onLoadDemo={handleLoadDemo}
          onGoToCockpit={() => setActiveView('cockpit')}
        />
      )}

      {activeView === 'directory' && (
        <StartupDirectorySection
          currentShowcase={analysisResult ? analysisResult.corporate_showcase : null}
          productDescription={productDescription}
          onVerifyShowcase={(showcase) => {
            setInitialHashShowcase(showcase);
            setActiveView('corporate-eval');
          }}
        />
      )}

      {/* Çekmeceler */}
      <SupportActionDrawer
        item={selectedSupport}
        productDescription={productDescription}
        metrics={analysisResult ? analysisResult.metrics : null}
        regularSgkTax={analysisResult ? analysisResult.corporate_showcase.regular_sgk_tax : undefined}
        onClose={() => setSelectedSupport(null)}
      />

      {analysisResult && (
        <CorporateActionDrawer
          lead={selectedCorporate}
          productDescription={productDescription}
          showcase={analysisResult.corporate_showcase}
          onClose={() => setSelectedCorporate(null)}
        />
      )}

      {activeView === 'investor' && analysisResult && (
        <InvestorSummaryModal
          summary={analysisResult.investor_summary}
          showcase={analysisResult.corporate_showcase}
          onClose={() => setActiveView('cockpit')}
        />
      )}

      {activeView === 'corporate-eval' && (
        <CorporateEvaluatorModal
          isOpen={true}
          initialShowcase={initialHashShowcase}
          currentShowcase={analysisResult ? analysisResult.corporate_showcase : null}
          onClose={() => setActiveView('cockpit')}
        />
      )}

      <AuditTrailDrawer
        trail={activeAuditTrail}
        onClose={() => setActiveAuditTrail(null)}
      />
    </SidebarLayout>
  );
};

export default App;
