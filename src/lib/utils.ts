import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, differenceInMinutes, startOfDay, endOfDay, subDays } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTime(date: Date | string | null | undefined): string {
  if (!date) return '-';
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'HH:mm');
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return '-';
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'dd-MMM-yyyy');
}

export function formatDateTimeShort(date: Date | string | null | undefined): string {
  if (!date) return '-';
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'dd-MMM HH:mm');
}

export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return '-';
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'dd-MMM-yyyy HH:mm');
}

export function calculateElapsedMins(startTime: Date | string, endTime?: Date | string | null): number {
  const start = typeof startTime === 'string' ? new Date(startTime) : startTime;
  const end = endTime ? (typeof endTime === 'string' ? new Date(endTime) : endTime) : new Date();
  return Math.max(0, differenceInMinutes(end, start));
}

export function deduplicateByField<T>(list: T[], keyFn: (item: T) => string): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of list) {
    const key = keyFn(item);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }
  return result;
}

export function getDateFilterRange(filterType?: string, customDateStr?: string) {
  const now = new Date();

  if (filterType === 'yesterday') {
    const yesterday = subDays(now, 1);
    return { start: startOfDay(yesterday), end: endOfDay(yesterday) };
  }

  if (filterType === 'last7') {
    const sevenDaysAgo = subDays(now, 7);
    return { start: startOfDay(sevenDaysAgo), end: endOfDay(now) };
  }

  if (filterType === 'custom' && customDateStr) {
    const customDate = new Date(customDateStr);
    return { start: startOfDay(customDate), end: endOfDay(customDate) };
  }

  if (filterType === 'all') {
    return null; // No date filter constraint
  }

  // Default: Today
  return { start: startOfDay(now), end: endOfDay(now) };
}

export interface RagResult {
  status: 'GREEN' | 'AMBER' | 'RED';
  label: string;
  badgeClass: string;
}

export function calculateRagStatus(
  type: string,
  outTime: Date | string,
  inTime?: Date | string | null
): RagResult {
  const elapsed = calculateElapsedMins(outTime, inTime);

  switch (type) {
    case 'Inter-site Transfer':
      if (elapsed <= 15) {
        return { status: 'GREEN', label: 'Normal', badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
      } else if (elapsed <= 25) {
        return { status: 'AMBER', label: 'Slight Delay', badgeClass: 'bg-amber-100 text-amber-800 border-amber-300' };
      } else {
        return { status: 'RED', label: 'Transit Overdue', badgeClass: 'bg-red-100 text-red-800 border-red-300' };
      }

    case 'Lunch':
      if (elapsed <= 45) {
        return { status: 'GREEN', label: 'Within Rule', badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
      } else if (elapsed <= 60) {
        return { status: 'AMBER', label: 'Lunch Overrun', badgeClass: 'bg-amber-100 text-amber-800 border-amber-300' };
      } else {
        return { status: 'RED', label: 'Excessive Lunch', badgeClass: 'bg-red-100 text-red-800 border-red-300' };
      }

    default:
      if (elapsed <= 60) {
        return { status: 'GREEN', label: 'Normal', badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
      } else if (elapsed <= 120) {
        return { status: 'AMBER', label: 'Warning', badgeClass: 'bg-amber-100 text-amber-800 border-amber-300' };
      } else {
        return { status: 'RED', label: 'Exit Overdue', badgeClass: 'bg-red-100 text-red-800 border-red-300' };
      }
  }
}
