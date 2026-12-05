import { useId, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CircleCheck, CircleExclamationPoint, Send } from 'lucide-react';
import { projectScenario, type TransferAssumption } from '@/lib/finance/scenario';
import { formatMoney } from '@/lib/format';
import { TrustLabel } from '@/components/ui/Badge';
import type { Expense, Remittance } from '@/types/domain';
import { cn } from '@/lib/cn';

/**
 * A self-contained, illustrative preview of the simulator for the landing page.
 * It runs the same deterministic engine as the app on a tiny fixed example.
 */
const DAY0 = '2026-01-01';
const day = (n: number) => `2026-01-${String(n + 1).padStart(2, '0')}`;
const bdt = (n: number) => ({ amountMinor: n * 100, currency: 'BDT' as const });

const transfer: Remittance = {
  id: 'demo-t', householdId: 'x', senderLabel: 'Monthly transfer', sendingCountry: 'AE',
  sent: { amountMinor: 225000, currency: 'AED' }, received: bdt(72980), fee: { amountMinor: 2500, currency: 'AED' },
  exchangeRate: 32.8, rateSource: 'sample', rateDate: null, expectedDate: day(3), originalExpectedDate: null,
  receivedDate: null, status: 'expected', reference: null, note: null, createdAt: '',
};
const mk = (id: string, title: string, d: number, amt: number, category: Expense['category']): Expense => ({
  id, householdId: 'x', title, category, amount: bdt(amt), dueDate: day(d), paidDate: null, status: 'unpaid',
  isRecurring: true, recurrence: 'monthly', note: null, createdAt: '',
});
const bills = [mk('rent', 'Rent', 6, 25000, 'housing'), mk('school', 'School fees', 10, 6500, 'education'), mk('emi', 'Loan instalment', 13, 6000, 'debt')];
const HORIZON = 16;
const BASE: TransferAssumption = { remittanceId: 'demo-t', sentAmountMinor: 225000, feeMinor: 2500, exchangeRate: 32.8, delayDays: 0 };
const INPUTS = { today: DAY0, horizonDays: HORIZON, currency: 'BDT' as const, startingBalanceMinor: 1_400_000, remittances: [transfer], expenses: bills };
const fmt = (minor: number) => formatMoney({ amountMinor: minor, currency: 'BDT' }, undefined, { compact: Math.abs(minor) >= 10_000_000 });

export function HeroSimulator() {
  const [delay, setDelay] = useState(0);
  const sliderId = useId();
  const result = useMemo(() => projectScenario(INPUTS, { ...BASE, delayDays: delay }), [delay]);

  const w = 460;
  const h = 120;
  const max = Math.max(...result.daily.map((d) => d.balanceMinor), 1);
  const min = Math.min(...result.daily.map((d) => d.balanceMinor), 0);
  const y = (v: number) => 12 + ((max - v) / (max - min || 1)) * (h - 24);
  const x = (i: number) => (i / HORIZON) * w;
  const path = result.daily.map((d, i) => (i === 0 ? `M${x(i).toFixed(1)},${y(d.balanceMinor).toFixed(1)}` : `H${x(i).toFixed(1)} V${y(d.balanceMinor).toFixed(1)}`)).join(' ');
  const zeroY = y(0);
  const transferIdx = Math.round((new Date(result.transferDate).getTime() - new Date(DAY0).getTime()) / 86400000);
  const short = result.shortfallMinor > 0;

  return (
    <div className="relative rounded-[24px] border border-line bg-surface p-5 shadow-lg sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">What-if check</p>
          <p className="mt-1 font-display text-lg font-semibold text-fg">What if the transfer is late?</p>
        </div>
        <TrustLabel>Example</TrustLabel>
      </div>

      <div className="mt-5">
        <div className="flex items-center justify-between text-[13px]">
          <label htmlFor={sliderId} className="font-medium text-fg">
            How many days late?
          </label>
          <span className="tabular rounded-md bg-surface-2 px-2 py-0.5 font-semibold text-fg">{delay === 0 ? 'On time' : `${delay} days late`}</span>
        </div>
        <input
          id={sliderId}
          type="range"
          min={0}
          max={10}
          value={delay}
          onChange={(e) => setDelay(Number(e.target.value))}
          className="mt-2 w-full cursor-pointer accent-[var(--primary)]"
          aria-valuetext={delay === 0 ? 'On time' : `${delay} days late`}
        />
      </div>

      <div className="relative mt-4 overflow-hidden rounded-2xl border border-line bg-surface-2/60 p-3">
        <svg viewBox={`0 0 ${w} ${h}`} className="h-28 w-full" preserveAspectRatio="none" aria-hidden>
          {zeroY < h && <line x1={0} x2={w} y1={zeroY} y2={zeroY} stroke="var(--negative)" strokeDasharray="4 4" strokeOpacity={0.5} />}
          <motion.path
            d={path}
            fill="none"
            stroke={short ? 'var(--chart-scenario)' : 'var(--chart-income)'}
            strokeWidth={2.5}
            strokeLinejoin="round"
            initial={false}
            animate={{ d: path }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          />
          {bills.map((b) => {
            const i = Number(b.dueDate.slice(-2)) - 1;
            return <line key={b.id} x1={x(i)} x2={x(i)} y1={0} y2={h} stroke="var(--line-strong)" strokeDasharray="2 4" />;
          })}
          <motion.line initial={false} x1={x(transferIdx)} x2={x(transferIdx)} animate={{ x1: x(transferIdx), x2: x(transferIdx) }} y1={0} y2={h} stroke="var(--primary)" strokeWidth={2} transition={{ duration: 0.3 }} />
        </svg>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-fg-subtle">
          <span className="inline-flex items-center gap-1">
            <Send className="size-3 text-primary" aria-hidden /> Transfer day {transferIdx + 1}
          </span>
          {bills.map((b) => (
            <span key={b.id}>
              {b.title} · day {Number(b.dueDate.slice(-2))}
            </span>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={short ? 'short' : 'ok'}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className={cn('mt-4 flex items-start gap-3 rounded-2xl p-3.5', short ? 'bg-caution-soft' : 'bg-positive-soft')}
          role="status"
        >
          {short ? <CircleExclamationPoint className="mt-0.5 size-5 shrink-0 text-caution" aria-hidden /> : <CircleCheck className="mt-0.5 size-5 shrink-0 text-positive" aria-hidden />}
          <p className="text-[13px] leading-5 text-fg">
            {short ? (
              <>
                <span className="font-semibold">{result.atRisk[0]?.label} is due before the money arrives.</span> Money would be short by{' '}
                <span className="tabular font-semibold">{fmt(result.shortfallMinor)}</span> for a while — {result.obligationsCovered} of {result.obligationsTotal} bills paid on time.
              </>
            ) : (
              <>
                <span className="font-semibold">All {result.obligationsTotal} bills paid on time.</span> Lowest money on hand{' '}
                <span className="tabular font-semibold">{fmt(result.lowestBalanceMinor)}</span>.
              </>
            )}
          </p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
