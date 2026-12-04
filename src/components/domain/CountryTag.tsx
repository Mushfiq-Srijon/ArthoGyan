import { countryInfo } from '@/lib/currencies';
import { cn } from '@/lib/cn';

/** Compact country code chip — consistent across platforms (flag emoji are not reliable on Windows). */
export function CountryTag({ code, className }: { code: string; className?: string }) {
  const info = countryInfo(code);
  return (
    <span
      title={info?.name ?? code}
      className={cn('inline-grid h-5 min-w-7 shrink-0 place-items-center rounded-md border border-line bg-surface px-1 text-[10px] font-bold tracking-wide text-fg-muted', className)}
    >
      <span aria-hidden>{code}</span>
      <span className="sr-only">{info?.name ?? code}</span>
    </span>
  );
}
