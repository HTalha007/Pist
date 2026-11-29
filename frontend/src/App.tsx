import React, { useState, useEffect, useMemo, useRef, useCallback, useDeferredValue } from 'react';
import { flushSync } from 'react-dom';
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
  ProjectionPoint,
  ScenarioType,
  Transaction,
} from './types';
import { fetchDemoCsv, analyzeStatement, simulateScenario } from './api';
import { NORMAL_KEY, allScenarioKeys, scenarioKey, scenariosFromKey } from './utils/scenarios';

type ScenarioCache = Record<string, AnalyzeResponse>;

export const App: React.FC = () => {
  const [activeView, setActiveViewRaw] = useState<NavView>('cockpit');
  const vtCount = useRef(0);

  /** Sayfa geçişi: View Transitions API (yalnızca içerik alanı), yoksa CSS giriş animasyonu. */
  const setActiveView = useCallback((view: NavView) => {
    type VT = { finished?: Promise<void>; ready?: Promise<void>; updateCallbackDone?: Promise<void> };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => VT };
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (doc.startViewTransition && !reduced) {
      // Geçiş adı yalnızca geçiş süresince etkin (bkz. index.css html.pist-vt)
      const root = document.documentElement;
      vtCount.current += 1;
      root.classList.add('pist-vt');
      const vt = doc.startViewTransition(() => {
        flushSync(() => setActiveViewRaw(view));
      });
      // Art arda hızlı gezinmede tarayıcı önceki geçişi atlar; bu beklenen bir durumdur, sessizce yut.
      const ignore = () => {};
      vt?.ready?.catch(ignore);
      vt?.updateCallbackDone?.catch(ignore);
      const done = () => {
        vtCount.current = Math.max(0, vtCount.current - 1);
        if (vtCount.current === 0) root.classList.remove('pist-vt');
      };
      if (vt?.finished) vt.finished.then(done, done);
      else done();
    } else {
      setActiveViewRaw(view);
    }
  }, []);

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

  // Analiz ve senaryo önbelleği
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isLoadingDemo, setIsLoadingDemo] = useState<boolean>(false);
  const [appError, setAppError] = useState<string | null>(null);
  /**
   * Tüm senaryo kombinasyonlarının motor çıktıları (anahtar: "normal", "inflation", "inflation+usd_plus_25" ...).
   * Analiz bitince bir kez, paralel olarak doldurulur; çip tıklaması yalnızca buradan okur (ağ isteği yok).
   */
  const [scenarioCache, setScenarioCache] = useState<ScenarioCache>({});
  const [activeScenarios, setActiveScenarios] = useState<ScenarioType[]>(['normal']);
  const precomputeAbort = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const lastResolvedKey = useRef<string>(NORMAL_KEY);

  // Drawer & Modal Durumları
  const [activeAuditTrail, setActiveAuditTrail] = useState<AuditTrail | null>(null);
  const [selectedSupport, setSelectedSupport] = useState<SupportItem | null>(null);
  const [selectedCorporate, setSelectedCorporate] = useState<CorporateLead | null>(null);
  const [initialHashShowcase, setInitialHashShowcase] = useState<CorporateShowcase | null>(null);

  // Çipler acil (urgent) durumla anında boyanır; grafik ve sayılar ertelenmiş değerle bir sonraki
  // (kesintiye uğratılabilir) render'da güncellenir — tıklamaya görsel yanıt grafikten bağımsız kalır.
  const deferredScenarios = useDeferredValue(activeScenarios);
  const activeKey = scenarioKey(deferredScenarios);
  // Seçili küme henüz hesaplanmadıysa son çözülmüş sonuç ekranda kalır (boş/sıçrama yok)
  if (scenarioCache[activeKey]) lastResolvedKey.current = activeKey;
  const analysisResult: AnalyzeResponse | null =
    scenarioCache[activeKey] ?? scenarioCache[lastResolvedKey.current] ?? scenarioCache[NORMAL_KEY] ?? null;
  const baselineMetrics = scenarioCache[NORMAL_KEY]?.metrics ?? null;
  const isScenarioPending = !!scenarioCache[NORMAL_KEY] && !scenarioCache[activeKey];

  const seriesByKey = useMemo(() => {
    const out: Record<string, ProjectionPoint[]> = {};
    Object.entries(scenarioCache).forEach(([k, v]) => {
      out[k] = v.projection_series;
    });
    return out;
  }, [scenarioCache]);

  const simParams = (txns: Transaction[], scenario: ScenarioType[], currentBalance: number) => ({
    transactions: txns,
    current_balance: currentBalance,
    expected_receivable_amount: expectedReceivableAmount,
    expected_receivable_date: expectedReceivableDate || null,
    extra_cash: extraCash,
    scenario,
    company_title: companyTitle || null,
    tax_id_vkn: taxIdVkn || null,
    include_runway_band: includeRunwayBand,
  });

  /** Normal sonucu yerleştirir ve kalan 15 kombinasyonu tek seferde, paralel hesaplatır. Eski istekler iptal edilir. */
  const precomputeScenarios = (base: AnalyzeResponse) => {
    precomputeAbort.current?.abort();
    const controller = new AbortController();
    precomputeAbort.current = controller;
    const gen = ++generation.current;
    setScenarioCache({ [NORMAL_KEY]: base });
    const keys = allScenarioKeys().filter((k) => k !== NORMAL_KEY);
    Promise.allSettled(
      keys.map((k) =>
        simulateScenario(
          simParams(base.transactions, scenariosFromKey(k), base.metrics.current_balance),
          controller.signal
        ).then((res) => [k, res] as const)
      )
    ).then((results) => {
      if (gen !== generation.current) return; // eski (iptal edilmiş) yanıtlar yok sayılır
      const filled: ScenarioCache = {};
      results.forEach((r) => {
        if (r.status === 'fulfilled') filled[r.value[0]] = r.value[1];
      });
      setScenarioCache((prev) => ({ ...prev, ...filled }));
      if (results.some((r) => r.status === 'rejected' && !(r.reason instanceof DOMException))) {
        setAppError('Bazı senaryolar hesaplanamadı; Normal görünüm kullanılabilir.');
      }
    });
  };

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
      setActiveScenarios(['normal']);
      precomputeScenarios(res);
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
      setActiveScenarios(['normal']);
      precomputeScenarios(res);
    } catch (err: any) {
      setAppError(err?.message || 'Ekstre analiz edilirken bir sorun oluştu.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  /** Çip tıklaması: yalnızca seçim durumu değişir; sonuç önbellekten aynı karede gelir. */
  const handleToggleScenario = useCallback((sc: ScenarioType) => {
    setActiveScenarios((prev) => {
      if (sc === 'normal') return ['normal'];
      const stress = prev.filter((s) => s !== 'normal');
      const next = stress.includes(sc) ? stress.filter((s) => s !== sc) : [...stress, sc];
      return next.length === 0 ? ['normal'] : next;
    });
  }, []);

  /** Ekstre satırı düzeltildiğinde Normal yeniden hesaplanır ve önbellek yeni verilerle tazelenir. */
  const handleUpdateTransaction = async (id: string, patch: Partial<Transaction>) => {
    const base = scenarioCache[NORMAL_KEY];
    if (!base) return;
    const updatedTxns = base.transactions.map((t) => (t.id === id ? { ...t, ...patch } : t));
    try {
      setAppError(null);
      const res = await simulateScenario(simParams(updatedTxns, ['normal'], base.metrics.current_balance));
      precomputeScenarios(res);
    } catch {
      setAppError('Düzeltme uygulanırken bir sorun oluştu.');
    }
  };

  useEffect(() => {
    if (window.location.hash && window.location.hash.startsWith('#showcase=')) {
      const parsed = decodeShowcaseFromHash(window.location.hash);
      if (parsed) {
        setInitialHashShowcase(parsed);
        setActiveView('corporate-eval');
      }
    }
    // İlk açılışta otomatik yükleme yok: Kokpit davetkâr bir başlangıç ekranı gösterir.
    // Sunum güvencesi: adreste ?demo=1 varsa örnek ekstre kendiliğinden yüklenir.
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1') {
      handleLoadDemo();
    }
    return () => precomputeAbort.current?.abort();
  }, []);

  return (
    <SidebarLayout
      activeView={activeView}
      onSelectView={setActiveView}
      hasAnalyzed={!!analysisResult}
    >
      {appError && (
        <div
          role="alert"
          className="mb-4 px-3.5 py-2.5 flex items-center justify-between gap-3 text-[12px] pist-enter"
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
          isLoadingDemo={isLoadingDemo}
          transactions={analysisResult ? analysisResult.transactions : []}
          onUpdateTransaction={handleUpdateTransaction}
          metrics={analysisResult ? analysisResult.metrics : null}
          baselineMetrics={baselineMetrics}
          auditTrails={analysisResult ? analysisResult.audit_trails : null}
          seriesByKey={seriesByKey}
          activeScenarios={activeScenarios}
          deferredScenarios={deferredScenarios}
          activeKey={activeKey}
          onToggleScenario={handleToggleScenario}
          isScenarioPending={isScenarioPending}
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
