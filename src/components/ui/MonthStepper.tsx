import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { MonthKey } from '@/types/domain';
import { shiftMonth } from '@/lib/dates';
import { formatMonth } from '@/lib/format';
import { cn } from '@/lib/cn';

interface MonthStepperProps {
  value: MonthKey;
  onChange: (m: MonthKey) => void;
  min?: MonthKey;
  max?: MonthKey;
  className?: string;
}

/** Previous / next month control with an animated label. */
export function MonthStepper({ value, onChange, min, max, className }: MonthStepperProps) {
  const prev = shiftMonth(value, -1);
  const next = shiftMonth(value, 1);
  const canPrev = !min || prev >= min;
  const canNext = !max || next <= max;
  const btn =
    'grid size-9 place-items-center rounded-[10px] text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg disabled:pointer-events-none disabled:opacity-35';
  return (
    <div className={cn('inline-flex items-center gap-1 rounded-control border border-line bg-surface p-0.5 shadow-xs', className)} role="group" aria-label="Choose month">
      <button type="button" className={btn} onClick={() => onChange(prev)} disabled={!canPrev} aria-label={`Previous month, ${formatMonth(prev)}`}>
        <ChevronLeft className="size-4" />
      </button>
      <div className="relative h-9 w-36 overflow-hidden text-center" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 grid place-items-center text-sm font-semibold text-fg"
          >
            {formatMonth(value)}
          </motion.span>
        </AnimatePresence>
      </div>
      <button type="button" className={btn} onClick={() => onChange(next)} disabled={!canNext} aria-label={`Next month, ${formatMonth(next)}`}>
        <ChevronRight className="size-4" />
      </button>
    </div>
  );
}
