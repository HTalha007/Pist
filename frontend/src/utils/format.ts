export const SAFE_PRIVACY_NOTE =
  'Kesin nakit ömrü ve nakit açığı tutarı kurumsal gizlilik gereği bu rapora dahil edilmez.';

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
