import {
  addDays as dfAddDays,
  addMonths as dfAddMonths,
  differenceInCalendarDays,
  differenceInCalendarMonths,
  endOfMonth,
  format,
  parseISO,
  startOfMonth,
} from 'date-fns';
import type { ISODate, MonthKey } from '@/types/domain';

/** Local calendar date helpers. All dates are plain YYYY-MM-DD strings. */

export function toISODate(d: Date): ISODate {
  return format(d, 'yyyy-MM-dd');
}

export function parseDate(d: ISODate): Date {
  return parseISO(d);
}

export function todayISO(): ISODate {
  return toISODate(new Date());
}

export function addDays(d: ISODate, days: number): ISODate {
  return toISODate(dfAddDays(parseDate(d), days));
}

export function addMonths(d: ISODate, months: number): ISODate {
  return toISODate(dfAddMonths(parseDate(d), months));
}

/** b − a in whole calendar days. */
export function daysBetween(a: ISODate, b: ISODate): number {
  return differenceInCalendarDays(parseDate(b), parseDate(a));
}

export function monthsBetween(a: ISODate, b: ISODate): number {
  return differenceInCalendarMonths(parseDate(b), parseDate(a));
}

export function monthKey(d: ISODate): MonthKey {
  return d.slice(0, 7);
}

export function monthStart(key: MonthKey): ISODate {
  return `${key}-01`;
}

export function monthEnd(key: MonthKey): ISODate {
  return toISODate(endOfMonth(parseDate(monthStart(key))));
}

export function shiftMonth(key: MonthKey, delta: number): MonthKey {
  return monthKey(toISODate(dfAddMonths(startOfMonth(parseDate(monthStart(key))), delta)));
}

/** Last `count` month keys ending at (and including) `end`. */
export function monthRange(end: MonthKey, count: number): MonthKey[] {
  return Array.from({ length: count }, (_, i) => shiftMonth(end, i - count + 1));
}

export function isWithin(d: ISODate, start: ISODate, end: ISODate): boolean {
  return d >= start && d <= end;
}

export function compareISO(a: ISODate, b: ISODate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
