import type { ReportSummary } from '@/types/api';
import { CATEGORIES } from '@/lib/categories';
import { minorToInput } from '@/lib/money';
import { toCsv } from '@/lib/download';
import { goalProgress } from '@/lib/finance/goals';

interface Fmt {
  money: (minor: number) => string;
  month: (k: string) => string;
}

/** Deterministic narrative built from the report figures (no AI). */
export function narrate(r: ReportSummary, f: Fmt): string[] {
  const lines: string[] = [];
  const received = r.remittances.filter((x) => x.status === 'received');
  const late = received.filter((x) => x.originalExpectedDate && x.receivedDate && x.receivedDate > x.originalExpectedDate);
  const span = `${f.month(r.months[0])} to ${f.month(r.months[r.months.length - 1])}`;
  lines.push(
    `From ${span} the household received ${f.money(r.totals.income.amountMinor)} from ${received.length} transfer${received.length === 1 ? '' : 's'} and paid ${f.money(r.totals.expenses.amountMinor)} in expenses, a net ${r.totals.net.amountMinor >= 0 ? 'surplus' : 'deficit'} of ${f.money(Math.abs(r.totals.net.amountMinor))}.`,
  );
  if (late.length) lines.push(`${late.length} transfer${late.length === 1 ? '' : 's'} arrived later than originally expected — timing, not only amount, affects the plan.`);
  const top = r.categories.slice(0, 2);
  const totalCat = r.categories.reduce((s, c) => s + c.amountMinor, 0);
  if (top.length && totalCat)
    lines.push(
      `${top.map((c) => `${CATEGORIES[c.category].label} (${Math.round((c.amountMinor / totalCat) * 100)}%)`).join(' and ')} ${top.length > 1 ? 'were' : 'was'} the largest share of paid spending.`,
    );
  const best = [...r.monthly].sort((a, b) => b.net - a.net)[0];
  const worst = [...r.monthly].sort((a, b) => a.net - b.net)[0];
  if (best && worst && best.month !== worst.month)
    lines.push(`The strongest month was ${f.month(best.month)} (net ${f.money(best.net)}); the tightest was ${f.month(worst.month)} (net ${f.money(worst.net)}).`);
  if (r.totals.expected.amountMinor > 0) lines.push(`${f.money(r.totals.expected.amountMinor)} is still expected and is not included in income received.`);
  return lines;
}

/** CSV export of the report: monthly summary, categories, remittance history and goals. Amounts in major units. */
export function reportCsv(r: ReportSummary, today: string): string {
  const cur = r.currency;
  const amt = (minor: number) => minorToInput(minor, cur);
  const rows: (string | number | null)[][] = [
    ['ArthoGyan report (sample data)', `Generated ${r.generatedAt}`],
    ['Currency', cur],
    [],
    ['Monthly summary'],
    ['Month', 'Income received', 'Expenses paid', 'Net'],
    ...r.monthly.map((m) => [m.month, amt(m.income), amt(m.expenses), amt(m.net)]),
    ['Total', amt(r.totals.income.amountMinor), amt(r.totals.expenses.amountMinor), amt(r.totals.net.amountMinor)],
    [],
    ['Paid expenses by category'],
    ['Category', 'Amount', 'Payments'],
    ...r.categories.map((c) => [CATEGORIES[c.category].label, amt(c.amountMinor), c.count]),
    [],
    ['Remittance history'],
    ['Date', 'Sender', 'Country', 'Status', 'Sent', 'Sent currency', 'Fee', 'Exchange rate', 'Rate source', 'Received', 'Received currency'],
    ...r.remittances.map((x) => [
      x.receivedDate ?? x.expectedDate,
      x.senderLabel,
      x.sendingCountry,
      x.status,
      minorToInput(x.sent.amountMinor, x.sent.currency),
      x.sent.currency,
      x.fee ? minorToInput(x.fee.amountMinor, x.fee.currency) : null,
      x.exchangeRate,
      x.rateSource === 'sample' ? 'illustrative sample' : x.rateSource,
      x.received ? minorToInput(x.received.amountMinor, x.received.currency) : null,
      x.received?.currency ?? null,
    ]),
    [],
    ['Savings goals'],
    ['Goal', 'Status', 'Saved', 'Target', 'Progress %', 'Target date'],
    ...r.goals.map((g) => [g.name, g.status, amt(g.current.amountMinor), amt(g.target.amountMinor), Math.round(goalProgress(g, today).percent), g.targetDate]),
  ];
  return toCsv(rows);
}
