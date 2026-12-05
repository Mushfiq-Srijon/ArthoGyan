import { useEffect, useId, useState } from 'react';
import { motion } from 'motion/react';
import { CalendarClock, Coins, Percent, RotateCcw, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { CurrencyCode } from '@/types/domain';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { TrustLabel } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Form';
import { Segmented } from '@/components/ui/Segmented';
import { RemittanceStatusBadge } from '@/components/domain/StatusBadges';
import { Disclosure, StepHeading } from '@/components/ui/Disclosure';
import { CountryTag } from '@/components/domain/CountryTag';
import { useFormat } from '@/hooks/useHousehold';
import { addDays } from '@/lib/dates';
import { formatRate } from '@/lib/format';
import { minorToInput, parseMajorToMinor } from '@/lib/money';
import { transferNetMinor } from '@/lib/finance/scenario';
import { cn } from '@/lib/cn';
import { PRESETS, type Horizon, type SimulatorState } from './useSimulator';

function Range({ id, value, min, max, step, onChange, ariaValueText, label }: { id: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; ariaValueText: string; label: string }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <input
      id={id}
      type="range"
      className="range-input"
      min={min}
      max={max}
      step={step}
      value={value}
      aria-label={label}
      aria-valuetext={ariaValueText}
      style={{ '--fill': `${Math.max(0, Math.min(100, pct))}%` } as React.CSSProperties}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  );
}

/** Text input that commits only valid values, while letting the user type freely. */
function AmountInput({ value, currency, onCommit, label, id }: { value: number; currency: CurrencyCode; onCommit: (minor: number) => void; label: string; id: string }) {
  const [text, setText] = useState(minorToInput(value, currency));
  useEffect(() => {
    setText((t) => (parseMajorToMinor(t, currency) === value ? t : minorToInput(value, currency)));
  }, [value, currency]);
  const invalid = parseMajorToMinor(text, currency) === null;
  return (
    <Input
      id={id}
      aria-label={label}
      aria-invalid={invalid || undefined}
      value={text}
      inputMode="decimal"
      leading={currency}
      onChange={(e) => {
        setText(e.target.value);
        const n = parseMajorToMinor(e.target.value, currency);
        if (n !== null) onCommit(n);
      }}
    />
  );
}

function RateInput({ value, onCommit, id }: { value: number; onCommit: (rate: number) => void; id: string }) {
  const [text, setText] = useState(String(value));
  useEffect(() => {
    setText((t) => (Number(t) === value ? t : String(value)));
  }, [value]);
  const valid = /^\d+(\.\d+)?$/.test(text.trim()) && Number(text) > 0;
  return (
    <Input
      id={id}
      aria-invalid={!valid || undefined}
      aria-describedby={`${id}-hint`}
      value={text}
      inputMode="decimal"
      onChange={(e) => {
        setText(e.target.value);
        const n = Number(e.target.value);
        if (/^\d+(\.\d+)?$/.test(e.target.value.trim()) && n > 0) onCommit(n);
      }}
    />
  );
}

export function ScenarioControls({ sim }: { sim: SimulatorState }) {
  const { money, base: fmtBase, date, currency, today } = useFormat();
  const ids = { delay: useId(), amount: useId(), fee: useId(), rate: useId() };
  const [moreOpen, setMoreOpen] = useState(false);
  const { transfer, base, assumption } = sim;
  if (!transfer || !base || !assumption) return null;

  const sentCur = transfer.sent.currency;
  const pct = Math.round((assumption.sentAmountMinor / Math.max(base.sentAmountMinor, 1)) * 100);
  const baselineDate = transfer.expectedDate > today ? transfer.expectedDate : today;
  const arrival = addDays(baselineDate, assumption.delayDays);
  const net = transferNetMinor(transfer, assumption, currency);
  const baseNet = transferNetMinor(transfer, base, currency);

  return (
    <Card>
      <CardHeader
        icon={<SlidersHorizontal />}
        title="Choose a situation"
        description="Try different situations. Nothing here changes your real records."
        action={
          <Button size="sm" variant="secondary" leftIcon={<RotateCcw className="size-3.5" />} onClick={sim.reset} disabled={!sim.isModified}>
            Reset
          </Button>
        }
      />
      <CardBody className="space-y-6">
        {sim.pending.length > 1 && (
          <fieldset>
            <legend className="mb-3">
              <StepHeading n={1} title="Which transfer?" />
            </legend>
            <div role="radiogroup" aria-label="Transfer to test" className="grid gap-2">
              {sim.pending.map((r) => {
                const active = r.id === transfer.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => sim.selectTransfer(r.id)}
                    className={cn(
                      'flex items-center gap-3 rounded-[14px] border p-3 text-left transition-all',
                      active ? 'border-primary bg-primary-soft shadow-xs' : 'border-line hover:border-line-strong hover:bg-surface-2',
                    )}
                  >
                    <CountryTag code={r.sendingCountry} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-fg">{r.senderLabel}</span>
                      <span className="block text-xs text-fg-subtle">
                        Est. {date(r.expectedDate)} · {money(r.sent)}
                      </span>
                    </span>
                    <RemittanceStatusBadge status={r.status} />
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        <div>
          <div className="mb-3">
            <StepHeading n={sim.pending.length > 1 ? 2 : 1} title="Pick what might happen" />
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => {
              const active = sim.activePreset === p.id;
              return (
                <motion.button
                  key={p.id}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  aria-pressed={active}
                  aria-label={`${p.label}: ${p.description}`}
                  onClick={() => (active ? sim.reset() : sim.applyPreset(p))}
                  className={cn(
                    'inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-[14px] font-semibold transition-colors',
                    active ? 'border-primary bg-primary text-primary-fg' : 'border-line bg-surface text-fg-muted hover:border-line-strong hover:text-fg',
                  )}
                >
                  {active && <Sparkles className="size-3.5" aria-hidden />}
                  {p.label}
                </motion.button>
              );
            })}
          </div>
        </div>

        <StepHeading n={sim.pending.length > 1 ? 3 : 2} title="Or set it yourself" />
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label htmlFor={ids.delay} className="flex items-center gap-1.5 text-[14px] font-medium text-fg">
              <CalendarClock className="size-4 text-fg-subtle" aria-hidden /> How many days late?
            </label>
            <span className={cn('tabular text-[13px] font-semibold', assumption.delayDays > 0 ? 'text-caution' : 'text-fg')}>
              {assumption.delayDays === 0 ? 'Not late' : `${assumption.delayDays} day${assumption.delayDays === 1 ? '' : 's'} late`}
            </span>
          </div>
          <Range
            id={ids.delay}
            label="Arrival delay in days"
            value={assumption.delayDays}
            min={0}
            max={30}
            step={1}
            onChange={(v) => sim.update({ delayDays: v })}
            ariaValueText={`${assumption.delayDays} days late, arriving ${date(arrival)}`}
          />
          <p className="mt-1.5 text-xs text-fg-subtle">
            Money would arrive <span className="font-medium text-fg">{date(arrival)}</span> · normally expected {date(baselineDate)}
            {transfer.status === 'delayed' && transfer.originalExpectedDate && ` (originally ${date(transfer.originalExpectedDate)})`}
          </p>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label htmlFor={ids.amount} className="flex items-center gap-1.5 text-[14px] font-medium text-fg">
              <Percent className="size-4 text-fg-subtle" aria-hidden /> How much is sent?
            </label>
            <span className={cn('tabular text-[13px] font-semibold', pct < 100 ? 'text-caution' : pct > 100 ? 'text-positive' : 'text-fg')}>{pct}% of the usual amount</span>
          </div>
          <Range
            id={ids.amount}
            label="Amount sent as a percentage of the expected amount"
            value={Math.min(150, Math.max(25, pct))}
            min={25}
            max={150}
            step={5}
            onChange={(v) => sim.update({ sentAmountMinor: Math.round((base.sentAmountMinor * v) / 100) })}
            ariaValueText={`${pct}% of expected, ${money({ amountMinor: assumption.sentAmountMinor, currency: sentCur })}`}
          />
          <div className="mt-2.5">
            <AmountInput id={`${ids.amount}-input`} label={`Amount sent in ${sentCur}`} value={assumption.sentAmountMinor} currency={sentCur} onCommit={(v) => sim.update({ sentAmountMinor: v })} />
          </div>
        </div>

        <Disclosure open={moreOpen} onToggle={() => setMoreOpen((v) => !v)} label="More options" hint="Change the sending fee or the exchange rate">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={ids.fee} className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-fg">
              <Coins className="size-3.5 text-fg-subtle" aria-hidden /> Transfer fee
            </label>
            <AmountInput id={ids.fee} label={`Transfer fee in ${sentCur}`} value={assumption.feeMinor} currency={sentCur} onCommit={(v) => sim.update({ feeMinor: v })} />
            <p className="mt-1.5 text-xs text-fg-subtle">Recorded: {money({ amountMinor: base.feeMinor, currency: sentCur })}</p>
          </div>
          <div>
            <label htmlFor={ids.rate} className="mb-1.5 flex flex-wrap items-center gap-1.5 text-[13px] font-medium text-fg">
              Exchange rate ({sentCur} → {currency}) <TrustLabel>Your guess</TrustLabel>
            </label>
            <RateInput id={ids.rate} value={assumption.exchangeRate} onCommit={(v) => sim.update({ exchangeRate: v })} />
            <p id={`${ids.rate}-hint`} className="mt-1.5 text-xs text-fg-subtle">
              Illustrative, not a live quote. Recorded {transfer.rateSource === 'user' ? 'user-entered' : 'sample'} rate {formatRate(base.exchangeRate)}
              {transfer.rateDate ? ` (${date(transfer.rateDate)})` : ''}.
            </p>
          </div>
        </div>
        </Disclosure>

        <div className="rounded-2xl border border-line bg-surface-2/60 p-4">
          <p className="text-[13px] text-fg-muted">The family would receive about</p>
          <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
            <span className="tabular font-display text-xl font-bold text-fg">{fmtBase(net)}</span>
            {net !== baseNet && (
              <span className={cn('tabular text-xs font-semibold', net < baseNet ? 'text-caution' : 'text-positive')}>
                {fmtBase(net - baseNet, { signed: true })} compared with normal
              </span>
            )}
          </p>
          <p className="mt-1 text-xs leading-5 text-fg-subtle">
            ({money({ amountMinor: assumption.sentAmountMinor, currency: sentCur })} − {money({ amountMinor: assumption.feeMinor, currency: sentCur })} fee) × {formatRate(assumption.exchangeRate)}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[14px] font-medium text-fg">Look ahead</span>
          <Segmented<`${Horizon}`>
            label="How far ahead to look"
            value={`${sim.horizon}`}
            onChange={(v) => sim.setHorizon(Number(v) as Horizon)}
            options={[
              { value: '30', label: '30 days' },
              { value: '45', label: '45 days' },
              { value: '60', label: '60 days' },
            ]}
          />
        </div>
      </CardBody>
    </Card>
  );
}
