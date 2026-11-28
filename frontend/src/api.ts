import {
  AnalyzeResponse,
  SimulateRequest,
  DemoCsvResponse,
  SalesMessageResponse,
  ApplicationPackageResponse,
  CorporateShowcase,
  ShowcaseVerifyResponse,
} from './types';

// Göreli yol: istekler Vite sunucusuna gider, Vite `/api`'yi yerel backend'e (127.0.0.1:8000) proxy'ler.
// Böylece uygulama ağdaki başka bir cihazdan açıldığında da API çağrıları çalışır; backend yalnızca localhost'ta kalır.
const API_BASE = '';

export async function fetchDemoCsv(): Promise<DemoCsvResponse> {
  const res = await fetch(`${API_BASE}/api/demo-csv`);
  if (!res.ok) {
    throw new Error('Demo ekstre verisi alınamadı');
  }
  return res.json();
}

export async function analyzeStatement(params: {
  csv_text: string;
  product_description: string;
  expected_receivable_amount: number;
  expected_receivable_date: string | null;
  extra_cash: number;
  company_title?: string | null;
  tax_id_vkn?: string | null;
  include_runway_band?: boolean;
}): Promise<AnalyzeResponse> {
  const res = await fetch(`${API_BASE}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Sunucu hatası' }));
    throw new Error(err.detail || 'Analiz sırasında hata oluştu');
  }
  return res.json();
}

export async function simulateScenario(params: SimulateRequest): Promise<AnalyzeResponse> {
  const res = await fetch(`${API_BASE}/api/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Simülasyon hatası' }));
    throw new Error(err.detail || 'Simülasyon hesaplanamadı');
  }
  return res.json();
}

export async function verifyShowcase(showcase: CorporateShowcase): Promise<ShowcaseVerifyResponse> {
  const res = await fetch(`${API_BASE}/api/showcase/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ showcase }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Doğrulama hatası' }));
    throw new Error(err.detail || 'Vitrin imzası doğrulanamadı');
  }
  return res.json();
}

export async function fetchSalesMessage(corporateId: string, productDescription: string): Promise<SalesMessageResponse> {
  const res = await fetch(`${API_BASE}/api/action/sales-message`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ corporate_id: corporateId, product_description: productDescription }),
  });
  if (!res.ok) {
    throw new Error('Satış mesajı oluşturulamadı');
  }
  return res.json();
}

export async function fetchApplicationPackage(
  supportId: string,
  productDescription: string,
  metrics?: Record<string, any> | null
): Promise<ApplicationPackageResponse> {
  const res = await fetch(`${API_BASE}/api/action/application-package`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      support_id: supportId,
      product_description: productDescription,
      metrics: metrics || undefined,
    }),
  });
  if (!res.ok) {
    throw new Error('Başvuru paketi oluşturulamadı');
  }
  return res.json();
}
