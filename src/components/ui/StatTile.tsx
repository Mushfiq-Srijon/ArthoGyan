import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/cn';
import { stagger } from '@/components/layout/PageHeader';

type Tone = 'primary' | 'positive' | 'caution' | 'negative' | 'info' | 'neutral';

const toneCls: Record<Tone, string> = {
  primary: 'bg-primary-soft text-primary',
  positive: 'bg-positive-soft text-positive',
  caution: 'bg-caution-soft text-caution',
  negative: 'bg-negative-soft text-negative',
  info: 'bg-info-soft text-info',
  neutral: 'bg-neutral-soft text-fg-muted',
};

interface StatTileProps {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon: ReactNode;
  tone?: Tone;
}

export function StatTile({ label, value, sub, icon, tone = 'primary' }: StatTileProps) {
  return (
    <motion.div variants={stagger.item} className="flex items-start gap-3 rounded-card border border-line bg-surface p-4 shadow-xs">
      <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl [&>svg]:size-[18px]', toneCls[tone])} aria-hidden>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-fg-muted">{label}</p>
        <p className="tabular mt-0.5 truncate font-display text-lg font-bold text-fg">{value}</p>
        {sub && <p className="mt-0.5 text-xs leading-4 text-fg-subtle">{sub}</p>}
      </div>
    </motion.div>
  );
}

export function StatGrid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={stagger.container} initial="hidden" animate="show" className={cn('grid gap-3 sm:grid-cols-2 xl:grid-cols-4', className)}>
      {children}
    </motion.div>
  );
}
