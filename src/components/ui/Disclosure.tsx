import { useId, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

/** “More options” pattern: optional or advanced fields stay folded away until the user asks for them. */
export function Disclosure({ open, onToggle, label, hint, children, className }: { open: boolean; onToggle: () => void; label: string; hint?: string; children: ReactNode; className?: string }) {
  const id = useId();
  return (
    <div className={cn('rounded-2xl border border-line', open && 'bg-surface-2/40', className)}>
      <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={id} className="flex w-full items-center gap-3 px-4 py-3 text-left">
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-semibold text-fg">{label}</span>
          {hint && <span className="block text-[13px] text-fg-subtle">{hint}</span>}
        </span>
        <span className="flex shrink-0 items-center gap-1 text-[13px] font-semibold text-primary">
          {open ? 'Hide' : 'Show'}
          <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} aria-hidden />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="space-y-4 px-4 pb-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Numbered step title used to break long forms into small, ordered parts. */
export function StepHeading({ n, title, hint }: { n: number; title: string; hint?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-fg" aria-hidden>
        {n}
      </span>
      <h3 className="text-[15px] font-semibold text-fg">
        <span className="sr-only">Step {n}: </span>
        {title}
      </h3>
      {hint && <span className="text-[13px] text-fg-subtle">{hint}</span>}
    </div>
  );
}
