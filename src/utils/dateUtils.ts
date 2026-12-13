export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseISODate(
  dateStr: string,
): { year: number; month: number; day: number } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }
  const [yStr, mStr, dStr] = dateStr.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() + 1 !== month ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function validateSessionDate(dateStr: string): string | null {
  const trimmed = dateStr.trim();
  if (!trimmed) {
    return 'Please choose a study date.';
  }
  const parsed = parseISODate(trimmed);
  if (!parsed) {
    return 'Enter a valid calendar date (YYYY-MM-DD).';
  }
  if (parsed.year < 2000 || parsed.year > 2100) {
    return 'Year must be between 2000 and 2100.';
  }
  const today = getTodayISO();
  if (trimmed > today) {
    return 'Study session date cannot be in the future.';
  }
  return null;
}

export function validateExamDate(dateStr: string): string | null {
  const trimmed = dateStr.trim();
  if (!trimmed) {
    return 'Please choose an exam date.';
  }
  const parsed = parseISODate(trimmed);
  if (!parsed) {
    return 'Enter a valid calendar date (YYYY-MM-DD).';
  }
  if (parsed.year < 2000 || parsed.year > 2100) {
    return 'Year must be between 2000 and 2100.';
  }
  return null;
}

export function diffDays(fromISO: string, toISO: string): number {
  const a = parseISODate(fromISO);
  const b = parseISODate(toISO);
  if (!a || !b) return 0;
  const utcA = Date.UTC(a.year, a.month - 1, a.day);
  const utcB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((utcB - utcA) / 86_400_000);
}

export function addDaysISO(baseISO: string, deltaDays: number): string {
  const parsed = parseISODate(baseISO);
  if (!parsed) return baseISO;
  const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + deltaDays));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(dateISO: string): string {
  const parsed = parseISODate(dateISO);
  if (!parsed) return dateISO;
  const today = getTodayISO();
  if (dateISO === today) return 'Today';
  if (dateISO === addDaysISO(today, -1)) return 'Yesterday';
  const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: parsed.year !== Number(today.slice(0, 4)) ? 'numeric' : undefined,
    timeZone: 'UTC',
  });
}

export function getShortDayLabel(dateISO: string): string {
  const parsed = parseISODate(dateISO);
  if (!parsed) return dateISO;
  const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
  return dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
}

export function formatMinutesToDuration(totalMinutes: number): string {
  const rounded = Math.round(totalMinutes);
  if (rounded < 60) return `${rounded}m`;
  const hrs = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return mins === 0 ? `${hrs}h` : `${hrs}h ${mins}m`;
}

export function formatHoursUnit(hours: number): string {
  const rounded = Math.round(hours * 10) / 10;
  const label = Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
  return `${label} ${rounded === 1 ? 'hour' : 'hours'}`;
}

export function formatCurrency(amount: number, currency = '₹'): string {
  const safe =
    Number.isFinite(amount) && amount > 0
      ? Math.round(amount * 100) / 100
      : 0;
  const formatted = Number.isInteger(safe)
    ? safe.toLocaleString('en-US')
    : safe.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
  return `${currency}${formatted}`;
}
