export const SAFE_PRIVACY_NOTE =
  'Kesin nakit ömrü ve nakit açığı tutarı kurumsal gizlilik gereği bu rapora dahil edilmez.';

/** 4.1 -> "4,1 ay" (Türkçe ondalık virgül). null -> "Nakit pozitif". */
export function formatMonthsTR(months: number | null | undefined, nullLabel = 'Nakit pozitif'): string {
  if (months === null || months === undefined || Number.isNaN(months)) return nullLabel;
  return `${months.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ay`;
}

/** 0.406 -> "%40,6" */
export function formatPercentTR(ratio: number, digits = 1): string {
  return `%${(ratio * 100).toLocaleString('tr-TR', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

/** İki ay değeri arasındaki farkı "−1,1 ay" / "+0,4 ay" biçiminde verir (görüntüleme amaçlı fark). */
export function formatMonthsDeltaTR(delta: number): string {
  const abs = Math.abs(delta).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  if (Math.abs(delta) < 0.05) return '0,0 ay';
  return `${delta < 0 ? '−' : '+'}${abs} ay`;
}

/** İmzalı vitrindeki "Seviye A/B/C" değerinin kullanıcı dilindeki karşılığı (yalnızca görüntüleme). */
export const TIER_LABEL: Record<string, string> = {
  'Seviye A': 'Güçlü',
  'Seviye B': 'Orta',
  'Seviye C': 'Sınırlı',
};

export const TIER_HELP: Record<string, string> = {
  'Seviye A': '60 günden uzun ekstre, en az 2 ayda düzenli SGK/vergi ödemesi ve en az 2 farklı müşteri tahsilatı.',
  'Seviye B': 'Ödeme düzeni görülüyor ancak ekstre süresi veya müşteri çeşitliliği henüz kısa.',
  'Seviye C': 'Ekstre çok kısa veya düzenli ödeme izi az; ön eleme için ek dönem önerilir.',
};

export function tierLabel(tier?: string | null): string {
  if (!tier) return '—';
  return TIER_LABEL[tier] || tier;
}

/** "Seviye 1: Kurucu Beyanı (CSV)" -> "Kurucu beyanı (banka ekstresi)" */
export function verificationLabel(level?: string | null): string {
  if (!level) return '—';
  if (level.includes('Kurucu')) return 'Kurucu beyanı (banka ekstresi)';
  if (level.includes('Resmi')) return 'Resmi belge ile teyitli';
  if (level.includes('Açık Bankacılık')) return 'Açık bankacılık ile teyitli';
  return level;
}

const METRIC_LABELS: Record<string, string> = {
  usd_expense_ratio: 'Döviz gider oranı',
  net_monthly_burn: 'Net aylık yakım',
  top_customer_share: 'En büyük müşteri payı',
  cash_gap_date: 'Nakit açığı tarihi',
  cash_gap_amount: 'İlk açık',
  runway_months: 'Nakit ömrü',
  monthly_revenue: 'Aylık gelir',
  monthly_burn: 'Aylık gider',
  current_balance: 'Kasa',
};

/**
 * Motorun "Kaynak: usd_expense_ratio=%40.6, net_monthly_burn=114.298 TL" notunu
 * "Döviz gider oranı %40,6 · Net aylık yakım 114.298 TL" biçimine çevirir.
 */
export function prettifySourceNote(note?: string | null): string {
  if (!note) return '';
  const body = note.replace(/^\s*Kaynak:\s*/i, '');
  const parts = body.split(/,\s*(?=[a-z_]+=)/i).map((part) => {
    const m = part.match(/^\s*([a-z_]+)\s*=\s*(.+?)\s*$/i);
    if (!m) return part.trim();
    const [, key, rawValue] = m;
    let value = rawValue;
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) value = formatDateTR(value);
    value = value.replace(/%(\d+)\.(\d+)/g, '%$1,$2');
    return `${METRIC_LABELS[key] || key.replace(/_/g, ' ')} ${value}`;
  });
  return parts.join(' · ');
}

/**
 * Motor/servis metinlerindeki ISO tarih, "(Runway)", "runway", "4.1 Ay" ve "%40.6" gibi
 * ifadeleri yalnızca görüntüleme için sade Türkçeye çevirir (kaynak veri değişmez).
 */
export function prettifyEngineText(text?: string | null): string {
  if (!text) return '';
  return text
    .replace(/\s*\(Runway\)/g, '')
    .replace(/(\d+)[.,](\d)\s*Ay\s+runway/gi, '$1,$2 aylık nakit ömrü')
    .replace(/\brunway\b/gi, 'nakit ömrü')
    .replace(/\d{4}-\d{2}-\d{2}/g, (iso) => formatDateTR(iso))
    .replace(/%(\d+)\.(\d+)/g, '%$1,$2')
    .replace(/(\d+)\.(\d) Ay\b/g, '$1,$2 ay');
}

/** "Konsantrasyon Uyarısı: Müşteri gelirinin ..." -> "Müşteri gelirinin ..." ve %51.2 -> %51,2 */
export function stripWarningPrefix(text?: string | null): string {
  if (!text) return '';
  return text.replace(/^[^:]{2,40}:\s*/, '').replace(/%(\d+)\.(\d+)/g, '%$1,$2');
}

export function formatCurrencyTR(amount: number): string {
  return `${Math.round(amount).toLocaleString('tr-TR')} TL`;
}

export function formatDateTR(isoDate?: string | null): string {
  if (!isoDate) return '—';
  const clean = isoDate.trim();
  const ymd = clean.slice(0, 10);
  const parts = ymd.split('-');
  if (parts.length === 3) {
    const year = Number(parts[0]);
    const month = Number(parts[1]) - 1;
    const day = Number(parts[2]);
    if (!Number.isNaN(year) && !Number.isNaN(month) && !Number.isNaN(day)) {
      return new Date(year, month, day).toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    }
  }
  const parsed = new Date(clean);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
  return clean;
}

export function formatShortDateTR(isoDate?: string | null): string {
  if (!isoDate) return '—';
  const clean = isoDate.trim();
  const ymd = clean.slice(0, 10);
  const parts = ymd.split('-');
  if (parts.length === 3) {
    const year = Number(parts[0]);
    const month = Number(parts[1]) - 1;
    const day = Number(parts[2]);
    if (!Number.isNaN(year) && !Number.isNaN(month) && !Number.isNaN(day)) {
      return new Date(year, month, day).toLocaleDateString('tr-TR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    }
  }
  const parsed = new Date(clean);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return clean;
}
