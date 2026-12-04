import { useEffect, useState } from 'react';
import { PiggyBank } from 'lucide-react';
import type { SavingsGoal } from '@/types/domain';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { MoneyField, moneyError } from '@/components/ui/MoneyInput';
import { useFormat } from '@/hooks/useHousehold';
import { minorToInput, parseMajorToMinor } from '@/lib/money';
import { useRecordContribution } from './hooks';

/** Records money the household has set aside for a goal (planning record only). */
export function ContributionDialog({ goal, onOpenChange }: { goal: SavingsGoal | null; onOpenChange: (open: boolean) => void }) {
  const { money } = useFormat();
  const record = useRecordContribution();
  const [value, setValue] = useState('');
  const currency = goal?.current.currency ?? 'BDT';

  useEffect(() => {
    if (goal) setValue(minorToInput(goal.plannedContribution.amountMinor, goal.plannedContribution.currency));
  }, [goal]);

  const err = moneyError(value, currency, false);
  const minor = parseMajorToMinor(value, currency) ?? 0;

  return (
    <Dialog
      open={Boolean(goal)}
      onOpenChange={onOpenChange}
      size="sm"
      icon={<PiggyBank />}
      title="Record a contribution"
      description={goal ? `Add money you have set aside for “${goal.name}”.` : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={record.isPending}>
            Cancel
          </Button>
          <Button
            disabled={Boolean(err)}
            loading={record.isPending}
            onClick={() => goal && record.mutate({ goal, amountMinor: minor }, { onSuccess: () => onOpenChange(false) })}
          >
            Record contribution
          </Button>
        </>
      }
    >
      {goal && (
        <div className="space-y-4">
          <MoneyField label="Amount set aside" currency={currency} value={value} onChange={setValue} allowZero={false} hint="Pre-filled with the planned monthly contribution." />
          <p className="rounded-xl bg-surface-2 px-3 py-2.5 text-xs leading-5 text-fg-muted">
            New saved total: <span className="tabular font-semibold text-fg">{money({ amountMinor: goal.current.amountMinor + (err ? 0 : minor), currency })}</span> of{' '}
            {money(goal.target)}. This updates the plan only — no money is moved.
          </p>
        </div>
      )}
    </Dialog>
  );
}
