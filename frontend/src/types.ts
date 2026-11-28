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
  runway_months: number;
  cash_gap_date: string | null;
  cash_gap_amount: number;
  top_customer_name: string | null;
  top_customer_share: number;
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
  type: 'credit' | 'grant' | 'tax_relief';
  provider: string;
  estimated_amount: number;
  amount_label: string;
  timeline: string;
  urgency_fit: string;
  fit_badge_color: string;
  description: string;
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
  contact_role_target: string;
}

export interface MoneyMap {
  ranking_reason: string;
  priority_side: 'supports' | 'corporates';
  supports: SupportItem[];
  corporates: CorporateLead[];
}

export interface CorporateShowcase {
  hygiene_badge: string;
  regular_sgk_tax: boolean;
  revenue_trend_label: string;
  operational_continuity_note: string;
  hidden_sensitive_note: string;
}

export interface HardQuestion {
  question: string;
  draft_answer: string;
}

export interface InvestorSummary {
  runway_months: number;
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
  fx_scenario: 'normal' | 'inflation' | 'usd_plus_25';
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
  disclaimer: string;
}

export interface DemoCsvResponse {
  csv_text: string;
  product_description: string;
  expected_receivable_amount: number;
  expected_receivable_date: string | null;
  extra_cash: number;
}
