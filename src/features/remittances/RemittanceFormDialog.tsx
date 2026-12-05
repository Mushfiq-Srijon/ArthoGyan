import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'motion/react';
import { Calculator, Send } from 'lucide-react';
import type { Remittance, RemittanceStatus } from '@/types/domain';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select, Textarea } from '@/components/ui/Form';
import { Disclosure, StepHeading } from '@/components/ui/Disclosure';
import { cn } from '@/lib/cn';
import { TrustLabel } from '@/components/ui/Badge';
import { REMITTANCE_STATUS } from '@/components/domain/StatusBadges';
import { CURRENCY_CODES, ILLUSTRATIVE_RATES_TO_BDT, SENDING_COUNTRIES, countryInfo } from '@/lib/currencies';
import { minorToInput, netReceived, parseMajorToMinor } from '@/lib/money';
import { formatRate } from '@/lib/format';
import { useFormat } from '@/hooks/useHousehold';
import { remittanceDefaults, remittanceSchema, toRemittanceInput, type RemittanceFormValues } from './schema';
import { useSaveRemittance } from './hooks';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  remittance: Remittance | null;
}

const STATUS_ORDER: RemittanceStatus[] = ['received', 'expected', 'delayed', 'cancelled'];

export function RemittanceFormDialog({ open, onOpenChange, remittance }: Props) {
  const { currency: base, money } = useFormat();
  const save = useSaveRemittance();
  const form = useForm<RemittanceFormValues>({
    resolver: zodResolver(remittanceSchema),
    defaultValues: remittanceDefaults(remittance, base),
    mode: 'onTouched',
  });
  const { register, handleSubmit, control, setValue, reset, formState } = form;
  const errors = formState.errors;

  useEffect(() => {
    if (open) reset(remittanceDefaults(remittance, base));
  }, [open, remittance, base, reset]);

  const [status, sentAmount, sentCurrency, fee, rate] = useWatch({ control, name: ['status', 'sentAmount', 'sentCurrency', 'fee', 'exchangeRate'] });

  const computed = useMemo(() => {
    const sent = parseMajorToMinor(sentAmount, sentCurrency);
    const feeMinor = fee ? parseMajorToMinor(fee, sentCurrency) : 0;
    const r = Number(rate);
    if (!sent || feeMinor === null || !(r > 0) || feeMinor >= sent) return null;
    return netReceived({ amountMinor: sent, currency: sentCurrency }, { amountMinor: feeMinor, currency: sentCurrency }, r, base);
  }, [sentAmount, sentCurrency, fee, rate, base]);

  const illustrative = ILLUSTRATIVE_RATES_TO_BDT[sentCurrency];

  async function onSubmit(values: RemittanceFormValues) {
    await save.mutateAsync({ id: remittance?.id, input: toRemittanceInput(values, base) });
    onOpenChange(false);
  }

  const pending = status === 'expected' || status === 'delayed';

  // Optional details stay folded away unless they already hold values or contain an error.
  const [showRate, setShowRate] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  useEffect(() => {
    if (open) {
      setShowRate(Boolean(remittance?.fee || remittance?.exchangeRate));
      setShowNotes(Boolean(remittance?.reference || remittance?.note));
    }
  }, [open, remittance]);
  const rateOpen = showRate || Boolean(errors.fee || errors.exchangeRate);
  const notesOpen = showNotes || Boolean(errors.reference || errors.note);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={<Send />}
      title={remittance ? 'Change this transfer' : 'Add money from abroad'}
      description="Follow the four steps. Fields marked * are needed; everything else is optional."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="remittance-form" loading={save.isPending}>
            {remittance ? 'Save changes' : 'Save transfer'}
          </Button>
        </>
      }
    >
      <form id="remittance-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-7">
        <section className="space-y-4">
          <StepHeading n={1} title="What happened?" />
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <div>
                <div role="radiogroup" aria-label="What happened to this transfer" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {STATUS_ORDER.map((s) => {
                    const meta = REMITTANCE_STATUS[s];
                    const active = field.value === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => field.onChange(s)}
                        className={cn(
                          'flex h-12 items-center justify-center gap-2 rounded-control border text-[14px] font-semibold transition-colors [&_svg]:size-4',
                          active ? 'border-primary bg-primary-soft text-primary shadow-xs' : 'border-line bg-surface text-fg-muted hover:border-line-strong hover:text-fg',
                        )}
                      >
                        {meta.icon}
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 rounded-xl bg-surface-2 px-3 py-2 text-[13px] leading-5 text-fg-muted">{REMITTANCE_STATUS[field.value].description}</p>
              </div>
            )}
          />
        </section>

        <section className="space-y-4">
          <StepHeading n={2} title="Who sent it?" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Sender" required error={errors.senderLabel?.message} hint="A label you recognise, e.g. “Karim Rahman”">
              {(p) => <Input {...p} {...register('senderLabel')} placeholder="Who sent it?" autoComplete="off" />}
            </Field>
            <Field label="Sending country" required error={errors.sendingCountry?.message}>
              {(p) => (
                <Select
                  {...p}
                  {...register('sendingCountry', {
                    onChange: (e) => {
                      const c = countryInfo(e.target.value);
                      if (c && !remittance) setValue('sentCurrency', c.currency);
                    },
                  })}
                >
                  {SENDING_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
        </section>

        <section className="space-y-4">
          <StepHeading n={3} title="How much?" />
          <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
            <Field label="Amount sent" required error={errors.sentAmount?.message} hint="In the money of the country it was sent from">
              {(p) => <Input {...p} {...register('sentAmount')} inputMode="decimal" placeholder="2250" leading={sentCurrency} />}
            </Field>
            <Field label="Currency">
              {(p) => (
                <Select {...p} {...register('sentCurrency')}>
                  {CURRENCY_CODES.filter((c) => c !== base).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
          <Field
            label={pending ? 'Taka you expect to receive' : 'Taka you received'}
            required={status === 'received'}
            optional={status !== 'received'}
            error={errors.receivedAmount?.message}
            hint={pending ? 'A guess is fine. It is only used for planning and is not counted as money you have.' : 'What actually arrived in taka, after fees.'}
          >
            {(p) => <Input {...p} {...register('receivedAmount')} inputMode="decimal" placeholder="72980" leading={base} disabled={status === 'cancelled'} />}
          </Field>

          <Disclosure open={rateOpen} onToggle={() => setShowRate((v) => !v)} label="Fee and exchange rate" hint="Optional — ArthoGyan can work out the taka amount for you">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Transfer fee" optional error={errors.fee?.message} hint={`Charged in ${sentCurrency}, taken before conversion`}>
              {(p) => <Input {...p} {...register('fee')} inputMode="decimal" placeholder="25" leading={sentCurrency} />}
            </Field>
            <Field
              label="Exchange rate used"
              optional
              error={errors.exchangeRate?.message}
              hint={`${base} per 1 ${sentCurrency}`}
              labelAction={
                illustrative ? (
                  <button
                    type="button"
                    className="text-xs font-medium text-primary hover:underline"
                    onClick={() => {
                      setValue('exchangeRate', String(illustrative), { shouldValidate: true });
                      setValue('rateSource', 'sample');
                    }}
                  >
                    Use sample {formatRate(illustrative)}
                  </button>
                ) : undefined
              }
            >
              {(p) => (
                <Input
                  {...p}
                  {...register('exchangeRate', { onChange: () => setValue('rateSource', 'user') })}
                  inputMode="decimal"
                  placeholder="32.80"
                />
              )}
            </Field>
          </div>
          <Controller
            control={control}
            name="rateSource"
            render={({ field }) =>
              rate ? (
                <TrustLabel>{field.value === 'sample' ? 'Illustrative sample rate — not a live quote' : 'User-entered rate'}</TrustLabel>
              ) : (
                <></>
              )
            }
          />

          <AnimatePresence initial={false}>
            {computed && status !== 'cancelled' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="flex flex-col gap-3 rounded-xl border border-dashed border-primary/40 bg-primary-soft/60 p-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="flex items-start gap-2 text-[13px] text-fg-muted">
                    <Calculator className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    <span>
                      ({sentAmount || 0} − {fee || 0}) {sentCurrency} × {rate} = <span className="tabular font-semibold text-fg">{money(computed)}</span>
                    </span>
                  </p>
                  <Button
                    size="xs"
                    variant="soft"
                    onClick={() => setValue('receivedAmount', minorToInput(computed.amountMinor, base), { shouldValidate: true })}
                  >
                    Use this amount
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          </Disclosure>
        </section>

        <section className="space-y-4">
          <StepHeading n={4} title="When?" />
          <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={status === 'delayed' ? 'New expected date' : 'Expected date'}
            required
            error={errors.expectedDate?.message}
            hint={status === 'received' ? 'When it was due to arrive' : 'An estimate — not a prediction'}
          >
            {(p) => <Input {...p} type="date" {...register('expectedDate')} />}
          </Field>
          {status === 'received' && (
            <Field label="Date received" required error={errors.receivedDate?.message}>
              {(p) => <Input {...p} type="date" {...register('receivedDate')} />}
            </Field>
          )}
          {status === 'delayed' && (
            <Field label="First expected on" optional error={errors.originalExpectedDate?.message}>
              {(p) => <Input {...p} type="date" {...register('originalExpectedDate')} />}
            </Field>
          )}
          </div>
        </section>

        <Disclosure open={notesOpen} onToggle={() => setShowNotes((v) => !v)} label="Reference number and note" hint="Optional — for example the exchange house receipt number">
          <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
            <Field label="Reference" optional error={errors.reference?.message}>
              {(p) => <Input {...p} {...register('reference')} placeholder="EXH-48655" autoComplete="off" />}
            </Field>
            <Field label="Note" optional error={errors.note?.message}>
              {(p) => <Textarea {...p} {...register('note')} rows={2} placeholder="Anything worth remembering about this transfer" />}
            </Field>
          </div>
        </Disclosure>
      </form>
    </Dialog>
  );
}
