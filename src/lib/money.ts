import type { CurrencyCode, Money } from '@/types/domain';
import { CURRENCIES } from './currencies';

/**
 * Money helpers. Amounts are integer minor units; arithmetic never mixes currencies.
 * Rounding happens once, at conversion time, and display rounding is left to Intl.
 */

export class CurrencyMismatchError extends Error {
  constructor(a: CurrencyCode, b: CurrencyCode) {
    super(`Cannot combine ${a} and ${b} without an explicit conversion.`);
    this.name = 'CurrencyMismatchError';
  }
}

export function money(amountMinor: number, currency: CurrencyCode): Money {
  return { amountMinor: Math.round(amountMinor), currency };
}

export function zero(currency: CurrencyCode): Money {
  return { amountMinor: 0, currency };
}

export function minorFactor(currency: CurrencyCode): number {
  return 10 ** CURRENCIES[currency].minorDigits;
}

/** Converts a major-unit number (e.g. 1234.5) to minor units. */
export function majorToMinor(major: number, currency: CurrencyCode): number {
  return Math.round(major * minorFactor(currency));
}

export function minorToMajor(minor: number, currency: CurrencyCode): number {
  return minor / minorFactor(currency);
}

/**
 * Parses user input such as "12,500.75" into minor units using string arithmetic,
 * avoiding binary floating-point error. Returns null for invalid input.
 */
export function parseMajorToMinor(input: string | number, currency: CurrencyCode): number | null {
  const s = String(input).trim().replace(/[,\s]/g, '');
  if (!/^\d+(\.\d*)?$/.test(s)) return null;
  const digits = CURRENCIES[currency].minorDigits;
  const [intPart, fracPart = ''] = s.split('.');
  const factor = 10 ** digits;
  let value = Number(intPart) * factor + Number((fracPart.slice(0, digits) || '0').padEnd(digits, '0'));
  if (fracPart.length > digits && Number(fracPart[digits]) >= 5) value += 1;
  return Number.isSafeInteger(value) ? value : null;
}

/** Formats minor units back into a plain editable string ("12500.75"). */
export function minorToInput(minor: number, currency: CurrencyCode): string {
  const digits = CURRENCIES[currency].minorDigits;
  const factor = 10 ** digits;
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(minor);
  const int = Math.floor(abs / factor);
  const frac = abs % factor;
  return frac === 0 ? `${sign}${int}` : `${sign}${int}.${String(frac).padStart(digits, '0').replace(/0+$/, '')}`;
}

function assertSame(a: Money, b: Money) {
  if (a.currency !== b.currency) throw new CurrencyMismatchError(a.currency, b.currency);
}

export function add(a: Money, b: Money): Money {
  assertSame(a, b);
  return { amountMinor: a.amountMinor + b.amountMinor, currency: a.currency };
}

export function subtract(a: Money, b: Money): Money {
  assertSame(a, b);
  return { amountMinor: a.amountMinor - b.amountMinor, currency: a.currency };
}

/** Sums amounts that must all share `currency`; throws on a mismatch instead of silently mixing. */
export function sum(items: Money[], currency: CurrencyCode): Money {
  let total = 0;
  for (const m of items) {
    if (m.currency !== currency) throw new CurrencyMismatchError(currency, m.currency);
    total += m.amountMinor;
  }
  return { amountMinor: total, currency };
}

/**
 * Converts using `rate` = units of `to` per 1 unit of `from`.
 * A single rounding step is applied to the target minor unit.
 */
export function convert(m: Money, rate: number, to: CurrencyCode): Money {
  if (!(rate > 0)) throw new RangeError('Exchange rate must be positive.');
  const scale = minorFactor(to) / minorFactor(m.currency);
  return { amountMinor: Math.round(m.amountMinor * rate * scale), currency: to };
}

/**
 * Net amount received for a transfer: (sent − fee) × rate.
 * The fee is only deducted when it is in the sending currency; otherwise it is
 * ignored here and must be shown separately (never subtract unlike currencies).
 */
export function netReceived(sent: Money, fee: Money | null, rate: number, to: CurrencyCode): Money {
  const base = fee && fee.currency === sent.currency ? subtract(sent, fee) : sent;
  return convert({ ...base, amountMinor: Math.max(0, base.amountMinor) }, rate, to);
}

export function percentOf(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return (part / whole) * 100;
}
