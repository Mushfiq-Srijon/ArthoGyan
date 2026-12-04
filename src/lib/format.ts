import { format as dfFormat, formatDistanceStrict } from 'date-fns';
import type { AppSettings, ISODate, Money, MonthKey } from '@/types/domain';
import { CURRENCIES } from './currencies';
import { minorToMajor } from './money';
import { parseDate, monthStart, daysBetween } from './dates';

export interface FormatPrefs {
  numberLocale: AppSettings['numberLocale'];
  currencyDisplay: AppSettings['currencyDisplay'];
  dateFormat: AppSettings['dateFormat'];
}

export const DEFAULT_FORMAT_PREFS: FormatPrefs = {
  numberLocale: 'en-IN',
  currencyDisplay: 'symbol',
  dateFormat: 'dmy',
};

export interface MoneyFormatOptions {
  compact?: boolean;
  signed?: boolean;
  /** Show minor digits even for whole amounts. */
  forceDecimals?: boolean;
}

const cache = new Map<string, Intl.NumberFormat>();
function nf(locale: string, opts: Intl.NumberFormatOptions) {
  const key = locale + JSON.stringify(opts);
  let f = cache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, opts);
    cache.set(key, f);
  }
  return f;
}

export function formatMoney(m: Money, prefs: FormatPrefs = DEFAULT_FORMAT_PREFS, opts: MoneyFormatOptions = {}): string {
  const major = minorToMajor(m.amountMinor, m.currency);
  const digits = CURRENCIES[m.currency].minorDigits;
  const whole = m.amountMinor % 10 ** digits === 0;
  const f = nf(prefs.numberLocale, {
    style: 'currency',
    currency: m.currency,
    currencyDisplay: prefs.currencyDisplay === 'code' ? 'code' : 'narrowSymbol',
    notation: opts.compact ? 'compact' : 'standard',
    maximumFractionDigits: opts.compact ? 1 : whole && !opts.forceDecimals ? 0 : digits,
    minimumFractionDigits: opts.compact ? 0 : whole && !opts.forceDecimals ? 0 : digits,
    signDisplay: opts.signed ? 'exceptZero' : 'auto',
  });
  // Intl inserts a non-breaking space after currency codes; keep it so values never wrap.
  return f.format(major);
}

export function formatNumber(n: number, prefs: FormatPrefs = DEFAULT_FORMAT_PREFS, maxFraction = 2): string {
  return nf(prefs.numberLocale, { maximumFractionDigits: maxFraction }).format(n);
}

export function formatRate(rate: number): string {
  return rate.toLocaleString('en-US', { maximumFractionDigits: 4, minimumFractionDigits: 2 });
}

export function formatPercent(value: number, maxFraction = 0): string {
  return `${value.toLocaleString('en-US', { maximumFractionDigits: maxFraction })}%`;
}

export function formatDate(d: ISODate, prefs: FormatPrefs = DEFAULT_FORMAT_PREFS, style: 'short' | 'long' | 'day' = 'short'): string {
  const date = parseDate(d);
  if (style === 'day') return dfFormat(date, prefs.dateFormat === 'dmy' ? 'd MMM' : 'MMM d');
  if (style === 'long') return dfFormat(date, prefs.dateFormat === 'dmy' ? 'EEEE, d MMMM yyyy' : 'EEEE, MMMM d, yyyy');
  return dfFormat(date, prefs.dateFormat === 'dmy' ? 'd MMM yyyy' : 'MMM d, yyyy');
}

export function formatMonth(key: MonthKey, style: 'long' | 'short' = 'long'): string {
  return dfFormat(parseDate(monthStart(key)), style === 'long' ? 'MMMM yyyy' : 'MMM yy');
}

/** "in 3 days", "2 days ago", "today". */
export function relativeDay(d: ISODate, today: ISODate): string {
  const diff = daysBetween(today, d);
  if (diff === 0) return 'today';
  if (diff === 1) return 'tomorrow';
  if (diff === -1) return 'yesterday';
  return diff > 0 ? `in ${diff} days` : `${Math.abs(diff)} days ago`;
}

export function timeAgo(iso: string): string {
  return formatDistanceStrict(new Date(iso), new Date(), { addSuffix: true });
}
