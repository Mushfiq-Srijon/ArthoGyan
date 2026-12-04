import { useEffect, useRef, useState, type HTMLAttributes } from 'react';
import { animate, motion, useInView, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/cn';

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden
      className={cn(
        'animate-shimmer rounded-lg bg-[linear-gradient(90deg,var(--surface-2)_0%,var(--surface-3)_45%,var(--surface-2)_90%)] bg-[length:200%_100%]',
        className,
      )}
      {...props}
    />
  );
}

/** Counts up to `value` when it enters the viewport or changes; formatting is supplied by the caller. */
export function AnimatedNumber({ value, format, className }: { value: number; format: (n: number) => string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-10% 0px' });
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(reduced ? value : 0);
  const fromRef = useRef(reduced ? value : 0);

  useEffect(() => {
    if (!inView) return;
    if (reduced) {
      setDisplay(value);
      fromRef.current = value;
      return;
    }
    // Count in coarse steps (e.g. whole taka for minor units) so intermediate frames never show stray decimals.
    const step = Math.abs(value - fromRef.current) >= 10_000 ? 100 : 1;
    const controls = animate(fromRef.current, value, {
      duration: 0.9,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setDisplay(Math.round(v / step) * step),
      onComplete: () => {
        fromRef.current = value;
        setDisplay(value);
      },
    });
    return () => controls.stop();
  }, [value, inView, reduced]);

  return (
    <span ref={ref} className={cn('tabular', className)}>
      <span aria-hidden>{format(display)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}

interface ProgressBarProps {
  value: number;
  tone?: 'primary' | 'positive' | 'caution' | 'negative';
  className?: string;
  label: string;
  size?: 'sm' | 'md';
}

const barTones = {
  primary: 'bg-primary',
  positive: 'bg-positive-strong',
  caution: 'bg-caution-strong',
  negative: 'bg-negative',
};

export function ProgressBar({ value, tone = 'primary', className, label, size = 'md' }: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className={cn('w-full overflow-hidden rounded-full bg-surface-3', size === 'sm' ? 'h-1.5' : 'h-2', className)}
    >
      <motion.div
        className={cn('h-full rounded-full', barTones[tone])}
        initial={{ width: 0 }}
        whileInView={{ width: `${pct}%` }}
        viewport={{ once: true }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      />
    </div>
  );
}

interface RingProps {
  value: number;
  size?: number;
  stroke?: number;
  tone?: 'primary' | 'positive' | 'caution' | 'negative';
  children?: React.ReactNode;
  label: string;
}

const ringColors = { primary: 'var(--primary)', positive: 'var(--positive-strong)', caution: 'var(--caution-strong)', negative: 'var(--negative)' };

export function ProgressRing({ value, size = 96, stroke = 9, tone = 'primary', children, label }: RingProps) {
  const pct = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={ringColors[tone]}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (pct / 100) * c }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-line bg-surface-2 px-1 font-sans text-[11px] font-medium text-fg-subtle">
      {children}
    </kbd>
  );
}
