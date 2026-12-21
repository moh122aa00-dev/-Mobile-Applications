import { ListStatus, MediaType } from '../domain/models';

export function formatScore(score: number | null | undefined): string {
  if (score == null || Number.isNaN(score) || score <= 0) return 'N/A';
  return score.toFixed(1);
}

export function formatCompactNumber(num: number | null | undefined): string {
  if (num == null || Number.isNaN(num)) return '—';
  if (num >= 1_000_000) return `${(Math.round(num / 100_000) / 10).toFixed(1)}M`;
  if (num >= 1_000) {
    if (num >= 10_000) return `${Math.round(num / 1_000)}K`;
    return `${(Math.round(num / 100) / 10).toFixed(1)}K`;
  }
  return String(num);
}

export function stripHtml(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function capitalize(str: string | null | undefined): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

export function formatStatusLabel(raw: string | null | undefined): string {
  if (!raw) return 'Unknown';
  const normalized = raw.toUpperCase();
  if (normalized === 'FINISHED' || normalized.includes('FINISHED')) return 'Completed';
  if (normalized === 'NOT_YET_RELEASED' || normalized.includes('NOT YET')) return 'Upcoming';
  if (normalized === 'HIATUS' || normalized.includes('HIATUS')) return 'On Hiatus';
  if (normalized === 'CANCELLED' || normalized.includes('DISCONTINUED')) return 'Discontinued';
  if (normalized === 'RELEASING' || normalized.includes('AIRING') || normalized.includes('PUBLISHING')) return 'Airing';
  return raw.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getListStatusLabel(status: ListStatus | null, type: MediaType): string {
  if (!status) return 'Add to List';
  switch (status) {
    case 'watching':
      return 'Watching';
    case 'reading':
      return 'Reading';
    case 'completed':
      return 'Completed';
    case 'plan':
      return type === 'anime' ? 'Plan to Watch' : 'Plan to Read';
    case 'on_hold':
      return 'On Hold';
    case 'dropped':
      return 'Dropped';
  }
}

export function getUnitLabel(type: MediaType, count?: number | null): string {
  if (type === 'anime') return count === 1 ? 'ep' : 'eps';
  return count === 1 ? 'ch' : 'chs';
}

export function getYearRangeOptions(): number[] {
  const currentYear = new Date().getFullYear();
  const years: number[] = [];
  for (let y = currentYear; y >= 1995; y -= 1) {
    years.push(y);
  }
  return years;
}

export function formatRelativeDate(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

export function getScoreColor(score: number | null | undefined): string {
  if (!score) return '#78719B';
  if (score >= 8.2) return '#10B981';
  if (score >= 7.0) return '#FBBF24';
  if (score >= 5.5) return '#60A5FA';
  return '#F43F5E';
}
