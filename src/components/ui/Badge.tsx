import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type Tone = 'neutral' | 'primary' | 'positive' | 'caution' | 'negative' | 'info';

const tones: Record<Tone, string> = {
  neutral: 'bg-neutral-soft text-fg-muted',
  primary: 'bg-primary-soft text-primary',
  positive: 'bg-positive-soft text-positive',
  caution: 'bg-caution-soft text-caution',
  negative: 'bg-negative-soft text-negative',
  info: 'bg-info-soft text-info',
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
  icon?: ReactNode;
  size?: 'sm' | 'md';
}

export function Badge({ tone = 'neutral', icon, size = 'sm', className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full font-medium [&>svg]:shrink-0',
        size === 'sm' ? 'h-6 px-2 text-xs [&>svg]:size-3.5' : 'h-7 px-2.5 text-[13px] [&>svg]:size-4',
        tones[tone],
        className,
      )}
      {...props}
    >
      {icon}
      {children}
    </span>
  );
}

/** Label marking illustrative/sample/scenario/AI content precisely (blueprint §10 trust UI). */
export function TrustLabel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md border border-dashed border-line-strong px-1.5 py-px text-[11px] font-medium text-fg-subtle',
        className,
      )}
    >
      {children}
    </span>
  );
}
