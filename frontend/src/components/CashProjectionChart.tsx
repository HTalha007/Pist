import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { ProjectionPoint } from '../types';
import { useTweenedNumber } from '../hooks/useTweenedNumber';
import { formatCurrencyTR, formatDateTR } from '../utils/format';
import {
  COMBINED_COLOR,
  NORMAL_COLOR,
  NORMAL_KEY,
  SCENARIO_META,
  STRESS_SCENARIOS,
  StressScenario,
} from '../utils/scenarios';

interface CashProjectionChartProps {
  /** Önbellekteki tüm senaryo serileri (anahtar -> seri). En az "normal" bulunur. */
  seriesByKey: Record<string, ProjectionPoint[]>;
  /** Seçili stres senaryoları (normal hariç) */
  activeScenarios: StressScenario[];
  /** Seçili kümenin birleşik anahtarı (2+ seçimde "Birlikte" çizgisi) */
  activeKey: string;
  height?: number;
}

interface OverlaySpec {
  id: string;
  dataKey: string;
  label: string;
  color: string;
  dash?: string;
  width: number;
}

const EXIT_MS = 320;

/** "900 bin", "−250 bin", "1,2 mn" */
export function formatAxisTR(v: number): string {
  const sign = v < 0 ? '−' : '';
  const abs = Math.abs(v);
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} mn`;
  }
  if (abs >= 1000) return `${sign}${Math.round(abs / 1000).toLocaleString('tr-TR')} bin`;
  return `${sign}${Math.round(abs)}`;
}

const shortDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
};

/** Ölçeği "güzel" bir adıma yuvarlar. */
function niceStep(range: number, ticks: number): number {
  const raw = range / Math.max(1, ticks);
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / pow;
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return nice * pow;
}

const CashProjectionChartInner: React.FC<CashProjectionChartProps> = ({
  seriesByKey,
  activeScenarios,
  activeKey,
  height = 260,
}) => {
  // 1) Tüm serileri ortak tarih eksenine oturt (eksik gün: önceki bakiye taşınır — bakiye adım fonksiyonudur)
  const rows = useMemo(() => {
    const keys = Object.keys(seriesByKey);
    const dateSet = new Set<string>();
    keys.forEach((k) => seriesByKey[k].forEach((p) => dateSet.add(p.date)));
    const dates = Array.from(dateSet).sort();
    const maps = keys.map((k) => [k, new Map(seriesByKey[k].map((p) => [p.date, p.balance]))] as const);
    const last: Record<string, number | undefined> = {};
    return dates.map((date) => {
      const row: Record<string, number | string> = { date };
      maps.forEach(([k, m]) => {
        const v = m.has(date) ? (m.get(date) as number) : last[k];
        if (v !== undefined) {
          row[k] = v;
          last[k] = v;
        }
      });
      return row;
    });
  }, [seriesByKey]);

  // 3) İstenen katmanlar: seçili tekil senaryolar + 2+ seçimde birleşik "Birlikte"
  const desired: OverlaySpec[] = useMemo(() => {
    const list: OverlaySpec[] = STRESS_SCENARIOS.filter((s) => activeScenarios.includes(s.id) && seriesByKey[s.id]).map(
      (s) => ({ id: s.id, dataKey: s.id, label: s.label, color: s.color, dash: s.dash, width: 1.6 })
    );
    if (activeScenarios.length >= 2 && seriesByKey[activeKey]) {
      list.push({ id: `combined:${activeKey}`, dataKey: activeKey, label: 'Birlikte', color: COMBINED_COLOR, width: 2.2 });
    }
    return list;
  }, [activeScenarios, activeKey, seriesByKey]);

  // 4) Çıkan katmanlar 320ms solarak kaybolur (art arda tıklamada geri gelirse iptal edilir)
  const [rendered, setRendered] = useState<(OverlaySpec & { exiting: boolean })[]>([]);
  const timers = useRef<Record<string, number>>({});
  useEffect(() => {
    setRendered((prev) => {
      const desiredIds = new Set(desired.map((d) => d.id));
      const next = desired.map((d) => {
        if (timers.current[d.id]) {
          window.clearTimeout(timers.current[d.id]);
          delete timers.current[d.id];
        }
        return { ...d, exiting: false };
      });
      prev.forEach((p) => {
        if (!desiredIds.has(p.id)) {
          next.push({ ...p, exiting: true });
          if (!timers.current[p.id]) {
            timers.current[p.id] = window.setTimeout(() => {
              delete timers.current[p.id];
              setRendered((cur) => cur.filter((c) => !(c.id === p.id && c.exiting)));
            }, EXIT_MS);
          }
        }
      });
      // Sabit çizim sırası: tekiller sabit sırada, birleşik en üstte
      const order = (id: string) => {
        const i = STRESS_SCENARIOS.findIndex((s) => s.id === id);
        return i >= 0 ? i : 99;
      };
      return next.sort((a, b) => order(a.id) - order(b.id));
    });
  }, [desired]);
  useEffect(() => () => Object.values(timers.current).forEach((t) => window.clearTimeout(t)), []);

  // 5) Dinamik ölçek: yalnızca o an görünen çizgiler (Normal + seçili katmanlar) + sıfır çizgisi.
  //    Hedef değişince alt/üst sınır ~400ms'de yumuşakça geçer; çizgi kesilmez, eksen sıçramaz.
  const target = useMemo(() => {
    const keys = [NORMAL_KEY, ...desired.map((d) => d.dataKey)];
    let min = 0;
    let max = 0;
    rows.forEach((row) => {
      keys.forEach((k) => {
        const v = row[k];
        if (typeof v === 'number') {
          if (v < min) min = v;
          if (v > max) max = v;
        }
      });
    });
    const step = niceStep(max - min || 1, 4);
    const lo = Math.floor(min / step) * step;
    const hi = Math.ceil(max / step) * step;
    const ticks: number[] = [];
    for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v));
    return { lo, hi, ticks };
  }, [rows, desired]);
  const lo = useTweenedNumber(target.lo, 400) ?? target.lo;
  const hi = useTweenedNumber(target.hi, 400) ?? target.hi;
  // Etiketler hedef ölçeğin sabit değerleridir (geçiş sırasında rakamlar titremez);
  // yalnızca o anki aralığa girenler gösterilir.
  const ticks = useMemo(
    () => target.ticks.filter((t) => t >= lo - 1 && t <= hi + 1),
    [target.ticks, lo, hi]
  );

  const visibleKeys = useMemo(
    () => [
      { key: NORMAL_KEY, label: 'Normal', color: NORMAL_COLOR, dash: undefined as string | undefined },
      ...rendered.filter((r) => !r.exiting).map((r) => ({ key: r.dataKey, label: r.label, color: r.color, dash: r.dash })),
    ],
    [rendered]
  );

  return (
    <div style={{ height }} className="w-full" role="img" aria-label="180 günlük nakit projeksiyonu grafiği">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="pistNormalFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#111111" stopOpacity={0.06} />
              <stop offset="100%" stopColor="#111111" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
          <XAxis
            dataKey="date"
            stroke="var(--chart-axis)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={28}
            tickFormatter={shortDate}
          />
          <YAxis
            stroke="var(--chart-axis)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            width={64}
            domain={[lo, hi]}
            ticks={ticks}
            allowDataOverflow
            tickFormatter={formatAxisTR}
          />
          <Tooltip
            isAnimationActive={false}
            cursor={{ stroke: 'var(--border-strong)', strokeWidth: 1 }}
            content={({ active, payload, label }) => {
              if (!active || !payload || !payload.length) return null;
              const row = payload[0].payload as Record<string, number>;
              return (
                <div
                  className="px-3 py-2 text-[12px] space-y-1 min-w-[190px]"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-control)',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {formatDateTR(String(label))}
                  </div>
                  {visibleKeys.map((s) =>
                    row[s.key] === undefined ? null : (
                      <div key={s.key} className="flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                          <svg width="14" height="6" aria-hidden="true">
                            <line x1="0" y1="3" x2="14" y2="3" stroke={s.color} strokeWidth="2" strokeDasharray={s.dash} />
                          </svg>
                          {s.label}
                        </span>
                        <span
                          className="font-semibold tabular-nums"
                          style={{ color: row[s.key] < 0 ? 'var(--pill-negative-text)' : 'var(--text-primary)' }}
                        >
                          {formatCurrencyTR(row[s.key])}
                        </span>
                      </div>
                    )
                  )}
                </div>
              );
            }}
          />
          <ReferenceLine y={0} stroke="var(--chart-zero-line)" strokeDasharray="4 4" strokeWidth={1} />

          {/* Sabit referans: Normal. Animasyonsuz — senaryo seçimiyle asla yeniden çizilmez. */}
          <Area
            type="linear"
            dataKey={NORMAL_KEY}
            name="Normal"
            stroke={NORMAL_COLOR}
            strokeWidth={1.75}
            fill="url(#pistNormalFill)"
            fillOpacity={1}
            dot={false}
            activeDot={{ r: 3.5, fill: 'var(--text-primary)', stroke: '#FFFFFF', strokeWidth: 2 }}
            isAnimationActive={false}
          />

          {/* Senaryo katmanları: girişte soldan sağa çizilir (CSS clip-path, 600ms ease-out), çıkışta solar.
              Recharts animasyonu kapalı: ölçek geçişi her karede yeniden çizse de çizim animasyonu kesilmez. */}
          {rendered.map((o) => (
            <Line
              key={o.id}
              className={`pist-scenario-line${o.exiting ? ' is-exiting' : ''}`}
              type="linear"
              dataKey={o.dataKey}
              name={o.label}
              stroke={o.color}
              strokeWidth={o.width}
              strokeDasharray={o.dash}
              dot={false}
              activeDot={o.exiting ? false : { r: 3, fill: o.color, stroke: '#FFFFFF', strokeWidth: 1.5 }}
              isAnimationActive={false}
              connectNulls
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};

/** Grafik tek örnek olarak kalır; yalnızca veri/seçim değişince güncellenir. */
export const CashProjectionChart = memo(CashProjectionChartInner);

export const scenarioLabel = (id: StressScenario) => SCENARIO_META[id].label;
