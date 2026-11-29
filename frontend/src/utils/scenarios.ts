import { ScenarioType } from '../types';

export type StressScenario = Exclude<ScenarioType, 'normal'>;

export interface ScenarioMeta {
  id: StressScenario;
  label: string;
  short: string;
  /** CSS rengi (token) */
  color: string;
  /** Renk körlüğü için ayrı çizgi stili */
  dash?: string;
  dashLabel: string;
}

/** Sabit sıra: renk ve çizgi stili her senaryo için hep aynıdır. */
export const STRESS_SCENARIOS: ScenarioMeta[] = [
  { id: 'inflation', label: 'Enflasyonist', short: 'Enflasyon', color: 'var(--scenario-inflation)', dash: undefined, dashLabel: 'düz' },
  { id: 'usd_plus_25', label: 'USD +%25', short: 'USD +%25', color: 'var(--scenario-usd)', dash: '7 4', dashLabel: 'kesikli' },
  { id: 'lose_top_customer', label: 'Ana müşteri kaybı', short: 'Müşteri kaybı', color: 'var(--scenario-customer)', dash: '2 3', dashLabel: 'noktalı' },
  { id: 'collection_delay_30d', label: 'Tahsilat +30 gün', short: 'Tahsilat +30g', color: 'var(--scenario-collection)', dash: '9 3 2 3', dashLabel: 'kesik-noktalı' },
];

export const SCENARIO_META: Record<StressScenario, ScenarioMeta> = Object.fromEntries(
  STRESS_SCENARIOS.map((s) => [s.id, s])
) as Record<StressScenario, ScenarioMeta>;

export const NORMAL_KEY = 'normal';
export const NORMAL_COLOR = 'var(--scenario-normal)';
export const COMBINED_COLOR = 'var(--scenario-combined)';

/** Seçili senaryo kümesinin kararlı önbellek anahtarı (sıra bağımsız). */
export function scenarioKey(scenarios: ScenarioType[]): string {
  const stress = STRESS_SCENARIOS.map((s) => s.id).filter((id) => scenarios.includes(id));
  return stress.length ? stress.join('+') : NORMAL_KEY;
}

/** Anahtardan motora gönderilecek senaryo listesi. */
export function scenariosFromKey(key: string): ScenarioType[] {
  return key === NORMAL_KEY ? ['normal'] : (key.split('+') as ScenarioType[]);
}

/** Normal dahil tüm 16 kombinasyonun anahtarları (önceden hesaplanır). */
export function allScenarioKeys(): string[] {
  const ids = STRESS_SCENARIOS.map((s) => s.id);
  const keys: string[] = [NORMAL_KEY];
  for (let mask = 1; mask < 1 << ids.length; mask++) {
    keys.push(ids.filter((_, i) => mask & (1 << i)).join('+'));
  }
  return keys;
}
