import { z } from 'zod';
import type { CurrencyCode, Remittance, RemittanceStatus } from '@/types/domain';
import type { RemittanceInput } from '@/types/api';
import { minorToInput, parseMajorToMinor } from '@/lib/money';
import { todayISO } from '@/lib/dates';
import { CURRENCY_CODES } from '@/lib/currencies';

const amountString = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Enter the ${label}`)
    .refine((v) => parseMajorToMinor(v, 'BDT') !== null, 'Use numbers only, e.g. 2250 or 2250.50')
    .refine((v) => (parseMajorToMinor(v, 'BDT') ?? 0) > 0, `The ${label} must be more than zero`);

const optionalAmount = z
  .string()
  .trim()
  .refine((v) => v === '' || parseMajorToMinor(v, 'BDT') !== null, 'Use numbers only');

export const remittanceSchema = z
  .object({
    senderLabel: z.string().trim().min(2, 'Enter who sent the money').max(60, 'Keep it under 60 characters'),
    sendingCountry: z.string().min(2, 'Choose a country'),
    status: z.enum(['expected', 'received', 'delayed', 'cancelled']),
    sentAmount: amountString('sent amount'),
    sentCurrency: z.enum(CURRENCY_CODES as [CurrencyCode, ...CurrencyCode[]]),
    fee: optionalAmount,
    exchangeRate: z
      .string()
      .trim()
      .refine((v) => v === '' || (/^\d+(\.\d+)?$/.test(v) && Number(v) > 0), 'Enter a positive rate, e.g. 32.80'),
    rateSource: z.enum(['user', 'sample']),
    receivedAmount: optionalAmount,
    expectedDate: z.string().min(1, 'Choose the expected date'),
    receivedDate: z.string(),
    originalExpectedDate: z.string(),
    reference: z.string().trim().max(40, 'Keep it under 40 characters'),
    note: z.string().trim().max(240, 'Keep notes under 240 characters'),
  })
  .superRefine((v, ctx) => {
    const sent = parseMajorToMinor(v.sentAmount, v.sentCurrency) ?? 0;
    const fee = v.fee ? parseMajorToMinor(v.fee, v.sentCurrency) ?? 0 : 0;
    if (fee >= sent && sent > 0) ctx.addIssue({ code: 'custom', path: ['fee'], message: 'The fee must be smaller than the amount sent' });
    if (v.status === 'received') {
      if (!v.receivedDate) ctx.addIssue({ code: 'custom', path: ['receivedDate'], message: 'Enter the date the money arrived' });
      else if (v.receivedDate > todayISO()) ctx.addIssue({ code: 'custom', path: ['receivedDate'], message: 'A received date cannot be in the future' });
      if (!v.receivedAmount)
        ctx.addIssue({ code: 'custom', path: ['receivedAmount'], message: 'Enter the amount that actually arrived (or calculate it from the rate)' });
    }
    if (v.status === 'delayed' && v.originalExpectedDate && v.originalExpectedDate > v.expectedDate)
      ctx.addIssue({ code: 'custom', path: ['expectedDate'], message: 'A delayed transfer’s new date should be after the original date' });
  });

export type RemittanceFormValues = z.infer<typeof remittanceSchema>;

export function remittanceDefaults(r: Remittance | null, base: CurrencyCode, preset?: Partial<RemittanceFormValues>): RemittanceFormValues {
  if (!r)
    return {
      senderLabel: '',
      sendingCountry: 'AE',
      status: 'expected',
      sentAmount: '',
      sentCurrency: 'AED',
      fee: '',
      exchangeRate: '',
      rateSource: 'user',
      receivedAmount: '',
      expectedDate: todayISO(),
      receivedDate: '',
      originalExpectedDate: '',
      reference: '',
      note: '',
      ...preset,
    };
  return {
    senderLabel: r.senderLabel,
    sendingCountry: r.sendingCountry,
    status: r.status,
    sentAmount: minorToInput(r.sent.amountMinor, r.sent.currency),
    sentCurrency: r.sent.currency,
    fee: r.fee ? minorToInput(r.fee.amountMinor, r.fee.currency) : '',
    exchangeRate: r.exchangeRate ? String(r.exchangeRate) : '',
    rateSource: r.rateSource ?? 'user',
    receivedAmount: r.received ? minorToInput(r.received.amountMinor, base) : '',
    expectedDate: r.expectedDate,
    receivedDate: r.receivedDate ?? '',
    originalExpectedDate: r.originalExpectedDate ?? '',
    reference: r.reference ?? '',
    note: r.note ?? '',
  };
}

export function toRemittanceInput(v: RemittanceFormValues, base: CurrencyCode): RemittanceInput {
  const status = v.status as RemittanceStatus;
  const fee = v.fee ? parseMajorToMinor(v.fee, v.sentCurrency) : null;
  const received = v.receivedAmount ? parseMajorToMinor(v.receivedAmount, base) : null;
  const rate = v.exchangeRate ? Number(v.exchangeRate) : null;
  return {
    senderLabel: v.senderLabel.trim(),
    sendingCountry: v.sendingCountry,
    status,
    sent: { amountMinor: parseMajorToMinor(v.sentAmount, v.sentCurrency) ?? 0, currency: v.sentCurrency },
    fee: fee !== null && fee > 0 ? { amountMinor: fee, currency: v.sentCurrency } : null,
    exchangeRate: rate,
    rateSource: rate ? v.rateSource : null,
    rateDate: rate ? (v.receivedDate || v.expectedDate) : null,
    received: status === 'cancelled' || received === null ? null : { amountMinor: received, currency: base },
    expectedDate: v.expectedDate,
    receivedDate: status === 'received' ? v.receivedDate : null,
    originalExpectedDate: status === 'delayed' && v.originalExpectedDate ? v.originalExpectedDate : null,
    reference: v.reference.trim() || null,
    note: v.note.trim() || null,
  };
}
