import { useId } from 'react';
import { cn } from '@/lib/cn';

export function LogoMark({ className }: { className?: string }) {
  // Unique per instance: a shared id would resolve to a copy inside a hidden (display: none) sidebar and not paint.
  const gradientId = `ag-mark-${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox="0 0 32 32" className={cn('size-8', className)} aria-hidden>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1e46b8" />
          <stop offset="1" stopColor="#0d2152" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${gradientId})`} />
      <path d="M8 22.5 14.2 9h3.6L24 22.5h-3.7l-1.3-3h-6l-1.3 3H8Zm6.2-6h3.6L16 12.2l-1.8 4.3Z" fill="#fff" />
      <circle cx="24.2" cy="8.8" r="2.7" fill="#2dd4bf" />
    </svg>
  );
}

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-[17px] font-bold tracking-tight text-fg">
            Artho<span className="text-primary">Gyan</span>
          </span>
          <span className="mt-1 max-w-[136px] whitespace-normal text-[8px] font-semibold leading-tight tracking-[0.01em] text-fg-muted sm:max-w-none sm:whitespace-nowrap sm:text-[9px]">
            Remittance &amp; Household Financial Planning
          </span>
        </span>
      )}
    </span>
  );
}
