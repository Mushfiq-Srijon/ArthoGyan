import { useEffect, useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'motion/react';
import { Calculator, Send } from 'lucide-react';
import type { Remittance, RemittanceStatus } from '@/types/domain';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select, Textarea } from '@/components/ui/Form';
import { Segmented } from '@/components/ui/Segmented';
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

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={<Send />}
      title={remittance ? 'Edit transfer' : 'Add a transfer'}
      description="Record money sent to the household. Sent and received amounts are kept separate."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="remittance-form" loading={save.isPending}>
            {remittance ? 'Save changes' : 'Add transfer'}
          </Button>
        </>
      }
    >
      <form id="remittance-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        <section className="space-y-4">
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <div>
                <p className="mb-1.5 text-[13px] font-medium text-fg">Status</p>
                <Segmented
                  fullWidth
                  size="md"
                  label="Transfer status"
                  value={field.value}
                  onChange={field.onChange}
                  options={STATUS_ORDER.map((s) => ({ value: s, label: REMITTANCE_STATUS[s].label }))}
                />
                <p className="mt-1.5 text-xs text-fg-subtle">{REMITTANCE_STATUS[field.value].description}</p>
              </div>
            )}
          />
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

        <section className="space-y-4 rounded-2xl border border-line bg-surface-2/50 p-4">
          <p className="text-[13px] font-semibold text-fg">Amounts</p>
          <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
            <Field label="Amount sent" required error={errors.sentAmount?.message}>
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
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Transfer fee" optional error={errors.fee?.message} hint={`Charged in ${sentCurrency}, deducted before conversion`}>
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

          <Field
            label={pending ? 'Estimated amount to receive' : 'Amount received'}
            required={status === 'received'}
            optional={status !== 'received'}
            error={errors.receivedAmount?.message}
            hint={pending ? 'Estimates are used for planning only and never counted as cash.' : 'What actually arrived, after fees and conversion.'}
          >
            {(p) => <Input {...p} {...register('receivedAmount')} inputMode="decimal" placeholder="72980" leading={base} disabled={status === 'cancelled'} />}
          </Field>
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
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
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
            <Field label="Originally expected" optional error={errors.originalExpectedDate?.message}>
              {(p) => <Input {...p} type="date" {...register('originalExpectedDate')} />}
            </Field>
          )}
        </section>

        <section className="grid gap-4 sm:grid-cols-[1fr_2fr]">
          <Field label="Reference" optional error={errors.reference?.message}>
            {(p) => <Input {...p} {...register('reference')} placeholder="EXH-48655" autoComplete="off" />}
          </Field>
          <Field label="Note" optional error={errors.note?.message}>
            {(p) => <Textarea {...p} {...register('note')} rows={2} placeholder="Anything worth remembering about this transfer" />}
          </Field>
        </section>
      </form>
    </Dialog>
  );
}
