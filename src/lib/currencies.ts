import type { CurrencyCode } from '@/types/domain';

export interface CurrencyInfo {
  code: CurrencyCode;
  name: string;
  minorDigits: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyInfo> = {
  BDT: { code: 'BDT', name: 'Bangladeshi taka', minorDigits: 2 },
  AED: { code: 'AED', name: 'UAE dirham', minorDigits: 2 },
  SAR: { code: 'SAR', name: 'Saudi riyal', minorDigits: 2 },
  MYR: { code: 'MYR', name: 'Malaysian ringgit', minorDigits: 2 },
  QAR: { code: 'QAR', name: 'Qatari riyal', minorDigits: 2 },
  KWD: { code: 'KWD', name: 'Kuwaiti dinar', minorDigits: 3 },
  USD: { code: 'USD', name: 'US dollar', minorDigits: 2 },
  GBP: { code: 'GBP', name: 'British pound', minorDigits: 2 },
  EUR: { code: 'EUR', name: 'Euro', minorDigits: 2 },
  SGD: { code: 'SGD', name: 'Singapore dollar', minorDigits: 2 },
};

export const CURRENCY_CODES = Object.keys(CURRENCIES) as CurrencyCode[];
export const SENDING_CURRENCIES: CurrencyCode[] = ['AED', 'SAR', 'MYR', 'QAR', 'KWD', 'SGD', 'USD', 'GBP', 'EUR'];

export interface CountryInfo {
  code: string;
  name: string;
  currency: CurrencyCode;
}

export const SENDING_COUNTRIES: CountryInfo[] = [
  { code: 'AE', name: 'United Arab Emirates', currency: 'AED' },
  { code: 'SA', name: 'Saudi Arabia', currency: 'SAR' },
  { code: 'MY', name: 'Malaysia', currency: 'MYR' },
  { code: 'QA', name: 'Qatar', currency: 'QAR' },
  { code: 'KW', name: 'Kuwait', currency: 'KWD' },
  { code: 'SG', name: 'Singapore', currency: 'SGD' },
  { code: 'US', name: 'United States', currency: 'USD' },
  { code: 'GB', name: 'United Kingdom', currency: 'GBP' },
  { code: 'IT', name: 'Italy', currency: 'EUR' },
];

export function countryInfo(code: string): CountryInfo | undefined {
  return SENDING_COUNTRIES.find((c) => c.code === code);
}

/**
 * Illustrative sample rates (units of BDT per 1 unit of source currency).
 * These are NOT live quotes and are always labelled as illustrative in the UI.
 */
export const ILLUSTRATIVE_RATES_TO_BDT: Partial<Record<CurrencyCode, number>> = {
  AED: 32.8,
  SAR: 32.1,
  MYR: 26.2,
  QAR: 33.1,
  KWD: 392.5,
  SGD: 92.4,
  USD: 120.4,
  GBP: 152.6,
  EUR: 130.2,
};
