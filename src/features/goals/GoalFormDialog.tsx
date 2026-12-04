import { useEffect, useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'motion/react';
import { Target } from 'lucide-react';
import type { SavingsGoal } from '@/types/domain';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Form';
import { useFormat } from '@/hooks/useHousehold';
import { goalProgress } from '@/lib/finance/goals';
import { cn } from '@/lib/cn';
import { goalDefaults, goalSchema, toGoalInput, type GoalFormValues } from './schema';
import { useSaveGoal } from './hooks';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goal: SavingsGoal | null;
}

export function GoalFormDialog({ open, onOpenChange, goal }: Props) {
  const { currency: baseCurrency, base, date, today } = useFormat();
  const currency = goal?.target.currency ?? baseCurrency;
  const save = useSaveGoal();
  const { register, handleSubmit, control, reset, formState } = useForm<GoalFormValues>({
    resolver: zodResolver(goalSchema),
    defaultValues: goalDefaults(goal),
    mode: 'onTouched',
  });
  const errors = formState.errors;

  useEffect(() => {
    if (open) reset(goalDefaults(goal));
  }, [open, goal, reset]);

  const values = useWatch({ control });

  /** Live feasibility preview from the same deterministic goal calculation used on the Goals page. */
  const preview = useMemo(() => {
    const parsed = goalSchema.safeParse(values);
    if (!parsed.success) return null;
    const input = toGoalInput(parsed.data, currency);
    return goalProgress({ ...input, id: 'preview', householdId: '', status: 'active', createdAt: '' }, today);
  }, [values, currency, today]);

  async function onSubmit(v: GoalFormValues) {
    await save.mutateAsync({ id: goal?.id, input: toGoalInput(v, currency) });
    onOpenChange(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      icon={<Target />}
      title={goal ? 'Edit savings goal' : 'Create a savings goal'}
      description="A planning target. ArthoGyan tracks the amounts you record — it does not hold or move money."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="goal-form" loading={save.isPending}>
            {goal ? 'Save changes' : 'Create goal'}
          </Button>
        </>
      }
    >
      <form id="goal-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Field label="Goal name" required error={errors.name?.message} hint="e.g. “Emergency fund”, “Eid expenses”, “Laptop for Nusrat”">
          {(p) => <Input {...p} {...register('name')} placeholder="What are you saving for?" autoComplete="off" />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Target amount" required error={errors.target?.message}>
            {(p) => <Input {...p} {...register('target')} inputMode="decimal" placeholder="60000" leading={currency} />}
          </Field>
          <Field label="Target date" required error={errors.targetDate?.message}>
            {(p) => <Input {...p} type="date" {...register('targetDate')} min={today} />}
          </Field>
          <Field label="Saved so far" required error={errors.current?.message} hint="What is already set aside for this goal">
            {(p) => <Input {...p} {...register('current')} inputMode="decimal" placeholder="0" leading={currency} />}
          </Field>
          <Field label="Planned monthly contribution" required error={errors.planned?.message}>
            {(p) => <Input {...p} {...register('planned')} inputMode="decimal" placeholder="4000" leading={currency} />}
          </Field>
        </div>

        <AnimatePresence initial={false} mode="wait">
          {preview && (
            <motion.div
              key={preview.health}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={cn(
                'rounded-2xl border p-4 text-[13px] leading-5',
                preview.health === 'needs-adjustment' ? 'border-caution/30 bg-caution-soft' : 'border-positive/25 bg-positive-soft',
              )}
              aria-live="polite"
            >
              <p className="font-semibold text-fg">
                {preview.health === 'achieved'
                  ? 'This goal is already reached.'
                  : preview.health === 'needs-adjustment'
                    ? `Needs about ${base(preview.requiredMonthlyMinor)}/month to arrive on time`
                    : `On track — ${base(preview.requiredMonthlyMinor)}/month is enough`}
              </p>
              {preview.health !== 'achieved' && (
                <p className="mt-1 text-fg-muted">
                  {base(preview.remainingMinor)} remaining over {preview.monthsLeft} month{preview.monthsLeft === 1 ? '' : 's'}.{' '}
                  {preview.projectedDate ? `At the planned contribution it would be reached around ${date(preview.projectedDate)}.` : 'With no monthly contribution it would not be reached.'}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <Field label="Note" optional error={errors.note?.message}>
          {(p) => <Textarea {...p} {...register('note')} rows={2} placeholder="Why this goal matters, or where the money is kept" />}
        </Field>
      </form>
    </Dialog>
  );
}
