export function formatPoints(value: number, unit?: 'FP' | 'REP' | 'pts'): string {
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
  return unit ? `${formatted} ${unit}` : formatted;
}

export function formatScore(score: number): string {
  if (!Number.isFinite(score)) return '0%';
  return `${Math.round(score)}%`;
}

export function formatRating(rating: number): string {
  if (!Number.isFinite(rating) || rating <= 0) return '0.0';
  return rating.toFixed(1);
}

export function formatProficiency(level: number): string {
  if (!Number.isFinite(level)) return '1.0';
  return level.toFixed(1);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const diffSec = Math.round((d.getTime() - Date.now()) / 1000);
  const abs = Math.abs(diffSec);
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

  if (abs < 60) return rtf.format(diffSec, 'second');
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour');
  if (abs < 2592000) return rtf.format(Math.round(diffSec / 86400), 'day');
  return formatDate(iso);
}

export function defaultDeadlineDateInput(daysAhead = 7): string {
  const target = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const yyyy = target.getFullYear();
  const mm = String(target.getMonth() + 1).padStart(2, '0');
  const dd = String(target.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function dateInputToIsoUtc(dateValue: string): string {
  if (!dateValue) {
    return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  }
  const parsed = new Date(`${dateValue}T18:00:00.000Z`);
  return Number.isNaN(parsed.getTime())
    ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    : parsed.toISOString();
}

export function isoToDateInput(iso: string | null | undefined): string {
  if (!iso) return defaultDeadlineDateInput(7);
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return defaultDeadlineDateInput(7);
  return d.toISOString().slice(0, 10);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function roundAwayFromZero(val: number): number {
  return Math.floor(val + 0.5);
}
