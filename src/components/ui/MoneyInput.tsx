import type { ReactNode } from 'react';
import type { CurrencyCode } from '@/types/domain';
import { parseMajorToMinor } from '@/lib/money';
import { Field, Input } from './Form';

interface MoneyFieldProps {
  label: ReactNode;
  currency: CurrencyCode;
  value: string;
  onChange: (v: string) => void;
  hint?: ReactNode;
  labelAction?: ReactNode;
  allowZero?: boolean;
  className?: string;
}

/** Validates a money string the same way forms do; returns an error message or undefined. */
export function moneyError(value: string, currency: CurrencyCode, allowZero = true): string | undefined {
  if (!value.trim()) return 'Enter an amount (0 if none)';
  const minor = parseMajorToMinor(value, currency);
  if (minor === null) return 'Use numbers only, e.g. 25000';
  if (!allowZero && minor <= 0) return 'The amount must be more than zero';
  return undefined;
}

/** Controlled amount input with the currency code shown inline and live validation. */
export function MoneyField({ label, currency, value, onChange, hint, labelAction, allowZero = true, className }: MoneyFieldProps) {
  const error = moneyError(value, currency, allowZero);
  return (
    <Field label={label} hint={hint} error={error} className={className} labelAction={labelAction}>
      {(p) => <Input {...p} value={value} onChange={(e) => onChange(e.target.value)} inputMode="decimal" leading={currency} autoComplete="off" />}
    </Field>
  );
}
