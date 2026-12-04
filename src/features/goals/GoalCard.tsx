import { motion } from 'motion/react';
import { Archive, ArchiveRestore, CalendarCheck, CalendarClock, CircleCheck, Ellipsis, Hourglass, Pencil, PiggyBank, Trash, TrendingUp, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import type { SavingsGoal } from '@/types/domain';
import type { GoalInput } from '@/types/api';
import { Card } from '@/components/ui/Card';
import { Badge, type Tone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProgressRing } from '@/components/ui/Display';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/Menu';
import { useFormat } from '@/hooks/useHousehold';
import { addMonths } from '@/lib/dates';
import type { GoalHealth, GoalProgress } from '@/lib/finance/goals';
import { cn } from '@/lib/cn';

export const GOAL_HEALTH: Record<GoalHealth, { label: string; tone: Tone; icon: ReactNode; ring: 'primary' | 'positive' | 'caution' | 'negative' }> = {
  achieved: { label: 'Reached', tone: 'positive', icon: <CircleCheck aria-hidden />, ring: 'positive' },
  'on-track': { label: 'On track', tone: 'primary', icon: <TrendingUp aria-hidden />, ring: 'primary' },
  'needs-adjustment': { label: 'Needs adjustment', tone: 'caution', icon: <TriangleAlert aria-hidden />, ring: 'caution' },
  'past-due': { label: 'Date passed', tone: 'negative', icon: <Hourglass aria-hidden />, ring: 'negative' },
  archived: { label: 'Archived', tone: 'neutral', icon: <Archive aria-hidden />, ring: 'primary' },
};

interface GoalCardProps {
  goal: SavingsGoal;
  progress: GoalProgress;
  onContribute: () => void;
  onEdit: () => void;
  onArchive: (archived: boolean) => void;
  onDelete: () => void;
  onApply: (patch: Partial<GoalInput>, message: string) => void;
  applying: boolean;
}

export function GoalCard({ goal, progress: p, onContribute, onEdit, onArchive, onDelete, onApply, applying }: GoalCardProps) {
  const { money, base, date, today } = useFormat();
  const h = GOAL_HEALTH[p.health];
  const cur = goal.target.currency;
  const fmt = (minor: number) => money({ amountMinor: minor, currency: cur });
  const archived = goal.status === 'archived';
  const extendTo = p.projectedDate ?? addMonths(today, 3);

  return (
    <Card className={cn('flex h-full flex-col p-5 transition-shadow hover:shadow-sm', archived && 'opacity-75')}>
      <div className="flex items-start gap-4">
        <ProgressRing value={p.percentVisual} tone={h.ring} label={`${Math.round(p.percent)}% of target saved`} size={84} stroke={8}>
          <span className="tabular font-display text-base font-bold text-fg">{Math.round(p.percent)}%</span>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-[15px] font-semibold leading-5 text-fg">{goal.name}</h3>
            <Menu>
              <MenuTrigger className="-mr-1.5 -mt-1 grid size-8 shrink-0 place-items-center rounded-lg text-fg-subtle hover:bg-surface-2 hover:text-fg" aria-label={`Actions for ${goal.name}`}>
                <Ellipsis className="size-4" />
              </MenuTrigger>
              <MenuContent className="w-52">
                {!archived && (
                  <MenuItem icon={<PiggyBank />} onSelect={onContribute}>
                    Record contribution
                  </MenuItem>
                )}
                <MenuItem icon={<Pencil />} onSelect={onEdit}>
                  Edit goal
                </MenuItem>
                <MenuItem icon={archived ? <ArchiveRestore /> : <Archive />} onSelect={() => onArchive(!archived)}>
                  {archived ? 'Restore goal' : 'Archive goal'}
                </MenuItem>
                <MenuSeparator />
                <MenuItem icon={<Trash />} tone="danger" onSelect={onDelete}>
                  Delete
                </MenuItem>
              </MenuContent>
            </Menu>
          </div>
          <Badge tone={h.tone} icon={h.icon} className="mt-1.5">
            {h.label}
          </Badge>
          <p className="mt-2.5 text-sm text-fg-muted">
            <span className="tabular font-display text-lg font-bold text-fg">{fmt(goal.current.amountMinor)}</span> of {fmt(goal.target.amountMinor)}
          </p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-4 text-xs">
        <div>
          <dt className="text-fg-subtle">Remaining</dt>
          <dd className="tabular mt-0.5 font-semibold text-fg">{fmt(p.remainingMinor)}</dd>
        </div>
        <div>
          <dt className="text-fg-subtle">Target date</dt>
          <dd className="mt-0.5 font-semibold text-fg">{date(goal.targetDate)}</dd>
        </div>
        <div>
          <dt className="text-fg-subtle">Planned / month</dt>
          <dd className="tabular mt-0.5 font-semibold text-fg">{fmt(goal.plannedContribution.amountMinor)}</dd>
        </div>
        <div>
          <dt className="text-fg-subtle">Needed / month</dt>
          <dd className={cn('tabular mt-0.5 font-semibold', p.monthlyGapMinor > 0 ? 'text-caution' : 'text-fg')}>
            {p.remainingMinor === 0 ? '—' : fmt(p.requiredMonthlyMinor)}
          </dd>
        </div>
      </dl>

      {!archived && (p.health === 'needs-adjustment' || p.health === 'past-due') && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn('mt-4 rounded-2xl border p-3.5', p.health === 'past-due' ? 'border-negative/25 bg-negative-soft' : 'border-caution/30 bg-caution-soft')}
        >
          <p className="text-[13px] leading-5 text-fg">
            {p.health === 'past-due'
              ? `The target date has passed with ${fmt(p.remainingMinor)} still to save.`
              : `At ${fmt(goal.plannedContribution.amountMinor)}/month this goal falls ${fmt(p.monthlyGapMinor)}/month short of its date.`}{' '}
            <span className="text-fg-muted">Choose one adjustment — nothing changes until you do.</span>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {p.health === 'needs-adjustment' && (
              <Button
                size="xs"
                variant="secondary"
                leftIcon={<TrendingUp className="size-3.5" />}
                disabled={applying}
                onClick={() => onApply({ plannedContribution: { amountMinor: p.requiredMonthlyMinor, currency: cur } }, `${goal.name}: contribution set to ${base(p.requiredMonthlyMinor)}/month`)}
              >
                Contribute {fmt(p.requiredMonthlyMinor)}/mo
              </Button>
            )}
            <Button
              size="xs"
              variant="secondary"
              leftIcon={<CalendarClock className="size-3.5" />}
              disabled={applying}
              onClick={() => onApply({ targetDate: extendTo }, `${goal.name}: target date moved to ${date(extendTo)}`)}
            >
              Move date to {date(extendTo)}
            </Button>
          </div>
        </motion.div>
      )}

      <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-xs text-fg-subtle">
        <span className="inline-flex items-center gap-1.5">
          <CalendarCheck className="size-3.5" aria-hidden />
          {p.health === 'achieved'
            ? 'Target reached'
            : p.projectedDate
              ? `At plan: reached ~${date(p.projectedDate)}`
              : 'No contribution planned'}
        </span>
        {!archived && p.health !== 'achieved' && (
          <Button size="xs" variant="soft" onClick={onContribute} leftIcon={<PiggyBank className="size-3.5" />}>
            Add
          </Button>
        )}
      </div>
    </Card>
  );
}
