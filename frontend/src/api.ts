import {
  AnalyzeResponse,
  SimulateRequest,
  DemoCsvResponse,
  SalesMessageResponse,
  ApplicationPackageResponse,
  CorporateShowcase,
  ShowcaseVerifyResponse,
  DirectoryListResponse,
  DirectoryPublishResponse,
  DirectoryContactResponse,
  PlanCatalogResponse,
  PlanId,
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

export async function simulateScenario(params: SimulateRequest, signal?: AbortSignal): Promise<AnalyzeResponse> {
  const res = await fetch(`${API_BASE}/api/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
    signal,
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

// FastAPI 422 yanıtlarında `detail` bir dizi olur; kullanıcıya okunur tek bir metin döndür.
function readErrorDetail(err: any, fallback: string): string {
  const detail = err?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (Array.isArray(detail)) {
    const fields = detail.map((d: any) => (Array.isArray(d?.loc) ? d.loc[d.loc.length - 1] : '')).filter(Boolean);
    if (fields.includes('contact_email')) return 'Lütfen geçerli bir e-posta adresi girin.';
    return fields.length ? `Lütfen şu alanları kontrol edin: ${fields.join(', ')}.` : fallback;
  }
  return fallback;
}

export class EntitlementError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function fetchPlans(): Promise<PlanCatalogResponse> {
  const res = await fetch(`${API_BASE}/api/plans`);
  if (!res.ok) {
    throw new Error('Plan kataloğu alınamadı');
  }
  return res.json();
}

export async function fetchDirectory(params?: {
  sector?: string;
  hygiene_tier?: string;
  verification_level?: string;
  include_tier_c?: boolean;
}): Promise<DirectoryListResponse> {
  const qs = new URLSearchParams();
  if (params?.sector) qs.set('sector', params.sector);
  if (params?.hygiene_tier) qs.set('hygiene_tier', params.hygiene_tier);
  if (params?.verification_level) qs.set('verification_level', params.verification_level);
  if (params?.include_tier_c) qs.set('include_tier_c', 'true');
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const res = await fetch(`${API_BASE}/api/directory${query}`);
  if (!res.ok) {
    throw new Error('Startup dizini yüklenemedi');
  }
  return res.json();
}

export async function publishToDirectory(
  payload: {
    showcase: CorporateShowcase;
    sector: string;
    product_one_liner: string;
    allow_tier_c_visibility: boolean;
    share_vkn_in_directory?: boolean;
  },
  plan: PlanId
): Promise<DirectoryPublishResponse> {
  const res = await fetch(`${API_BASE}/api/directory/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Pist-Plan': plan,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Yayınlama yetkisi reddedildi' }));
    throw new EntitlementError(readErrorDetail(err, 'Yayınlama başarısız'), res.status);
  }
  return res.json();
}

export async function requestDirectoryContact(
  profileId: string,
  payload: {
    corporate_name: string;
    contact_email: string;
    message: string;
  },
  plan: PlanId
): Promise<DirectoryContactResponse> {
  const res = await fetch(`${API_BASE}/api/directory/${profileId}/contact-request`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Pist-Plan': plan,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'İletişim talebi yetkisi reddedildi' }));
    throw new EntitlementError(readErrorDetail(err, 'İletişim talebi gönderilemedi'), res.status);
  }
  return res.json();
}
