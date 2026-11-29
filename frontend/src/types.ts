export type ScenarioType =
  | 'normal'
  | 'inflation'
  | 'usd_plus_25'
  | 'lose_top_customer'
  | 'collection_delay_30d';

export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  balance?: number | null;
  direction: 'in' | 'out';
  category: 'maas' | 'sgk_vergi' | 'bulut_ai' | 'abonelik' | 'kira_ofis' | 'musteri_geliri' | 'yatirim_fonlama' | 'diger';
  currency_exposure: 'TRY' | 'USD';
  is_recurring: boolean;
  vendor_group?: string | null;
}

export interface AuditTrail {
  title: string;
  formula_text: string;
  explanation: string;
  source_transaction_ids: string[];
  source_rows_preview: Array<Record<string, any>>;
}

export interface AuditTrails {
  runway: AuditTrail;
  cash_gap: AuditTrail;
  monthly_burn: AuditTrail;
  usd_exposure: AuditTrail;
}

export interface FinancialMetrics {
  current_balance: number;
  monthly_revenue: number;
  monthly_burn: number;
  net_monthly_burn: number;
  usd_expense_ratio: number;
  runway_months: number | null;
  is_cash_positive: boolean;
  runway_pessimistic?: number | null;
  runway_optimistic?: number | null;
  cash_gap_date: string | null;
  cash_gap_amount: number;
  top_customer_name: string | null;
  top_customer_share: number;
  data_period_days: number;
  data_warnings: string[];
  assumptions: string[];
}

export interface ProjectionPoint {
  date: string;
  balance: number;
  label?: string | null;
  is_gap_point: boolean;
}

export interface SupportItem {
  id: string;
  name: string;
  type: 'credit' | 'grant' | 'geri_odemeli_destek' | 'tax_relief' | 'internal';
  category_group: 'external_finance' | 'public_grant' | 'tax_incentive' | 'internal_lever';
  provider: string;
  estimated_amount: number;
  amount_label: string;
  timeline: string;
  urgency_fit: string;
  fit_badge_color: string;
  description: string;
  tradeoff_cost: string;
  tradeoff_requirement: string;
  source_url?: string | null;
  requires_kvkk_consent: boolean;
  disclaimer: string;
}

export interface CorporateLead {
  id: string;
  company_name: string;
  industry: string;
  signal_type: string;
  signal_summary: string;
  sales_cycle_estimate: string;
  match_reason: string;
  source: string;
  source_document?: string | null;
  source_year?: string | null;
  source_section?: string | null;
  accessed_at?: string | null;
  is_verified_source: boolean;
  prototype_notice: string;
  contact_role_target: string;
}

export interface MoneyMap {
  ranking_reason: string;
  priority_side: 'supports' | 'corporates';
  supports: SupportItem[];
  corporates: CorporateLead[];
}

export interface CorporateShowcase {
  company_title?: string | null;
  tax_id_vkn?: string | null;
  identity_verification_note: string;
  hygiene_tier: 'Seviye A' | 'Seviye B' | 'Seviye C';
  hygiene_badge: string;
  tier_criteria: string[];
  late_sgk_payment_detected: boolean;
  distinct_sgk_months: number;
  distinct_customer_count: number;
  data_period_days: number;
  regular_sgk_tax: boolean;
  revenue_trend_label: string;
  operational_continuity_note: string;
  verification_level: 'Seviye 1: Kurucu Beyanı (CSV)' | 'Seviye 2: Resmi Belge' | 'Seviye 3: Açık Bankacılık';
  optional_runway_band?: string | null;
  optional_runway_band_basis: string;
  schema_version: string;
  generated_at: string;
  expires_at: string;
  signature_alg: 'HMAC-SHA256';
  signature: string;
  solvency_disclaimer: string;
  hidden_sensitive_note: string;
}

export interface ShowcaseVerifyResponse {
  is_valid: boolean;
  is_expired: boolean;
  schema_valid: boolean;
  status_label: string;
  verified_at: string;
}

export interface HardQuestion {
  question: string;
  draft_answer: string;
  source_metric_note?: string;
}

export interface InvestorSummary {
  runway_months: number | null;
  cash_gap_date: string | null;
  cash_gap_amount: number;
  net_monthly_burn: number;
  usd_expense_ratio: number;
  top_customer_name: string | null;
  top_customer_share: number;
  top_customer_risk: string;
  hard_questions: HardQuestion[];
}

export interface AnalyzeResponse {
  transactions: Transaction[];
  metrics: FinancialMetrics;
  audit_trails: AuditTrails;
  projection_series: ProjectionPoint[];
  money_map: MoneyMap;
  corporate_showcase: CorporateShowcase;
  investor_summary: InvestorSummary;
}

export interface SimulateRequest {
  transactions: Transaction[];
  current_balance: number;
  expected_receivable_amount: number;
  expected_receivable_date: string | null;
  extra_cash: number;
  scenario: ScenarioType[];
  company_title?: string | null;
  tax_id_vkn?: string | null;
  include_runway_band?: boolean;
}

export interface SalesMessageResponse {
  subject: string;
  message: string;
  signal_used: string;
  target_role: string;
  cta_note: string;
  disclaimer: string;
}

export interface ApplicationPackageResponse {
  title: string;
  program_name: string;
  summary_bullets: string[];
  financial_snapshot: Record<string, any>;
  checklist: string[];
  requires_kvkk_consent: boolean;
  kvkk_notice: string;
  disclaimer: string;
}

export interface DemoCsvResponse {
  csv_text: string;
  product_description: string;
  expected_receivable_amount: number;
  expected_receivable_date: string | null;
  extra_cash: number;
}

export type PlanId = 'founder_free' | 'founder_pro' | 'corporate_free' | 'corporate_pro';

export interface DirectoryProfile {
  id: string;
  company_title: string;
  sector: string;
  product_one_liner: string;
  hygiene_tier: 'Seviye A' | 'Seviye B' | 'Seviye C';
  verification_level:
    | 'Seviye 1: Kurucu Beyanı (CSV)'
    | 'Seviye 2: Resmi Belge'
    | 'Seviye 3: Açık Bankacılık';
  generated_at: string;
  expires_at: string;
  signature: string;
  is_sample: boolean;
  visibility_opt_in: boolean;
  showcase: CorporateShowcase;
}

export interface DirectoryListResponse {
  profiles: DirectoryProfile[];
  available_sectors: string[];
  hidden_tier_c_count: number;
  hidden_expired_count: number;
  trust_boundary_note: string;
}

export interface DirectoryPublishResponse {
  status: string;
  profile: DirectoryProfile;
  storage_note: string;
}

export interface DirectoryContactResponse {
  status: string;
  profile_id: string;
  company_title: string;
  pilot_access_used: boolean;
  note: string;
}

export interface PlanDefinition {
  id: PlanId;
  role: 'founder' | 'corporate';
  name: string;
  price_label: string;
  features: string[];
  locked_features: string[];
}

export interface PlanCatalogResponse {
  pricing_is_placeholder: boolean;
  pilot_free_corporate_access: boolean;
  ranking_independent_of_plan: boolean;
  phase_note: string;
  plans: Record<PlanId, PlanDefinition>;
}
