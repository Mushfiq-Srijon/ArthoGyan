import { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'motion/react';
import { Receipt } from 'lucide-react';
import type { Expense } from '@/types/domain';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Checkbox, Field, Input, Select, Textarea } from '@/components/ui/Form';
import { Segmented } from '@/components/ui/Segmented';
import { CATEGORY_LIST } from '@/lib/categories';
import { todayISO } from '@/lib/dates';
import { useFormat } from '@/hooks/useHousehold';
import { expenseDefaults, expenseSchema, RECURRENCE_LABEL, toExpenseInput, type ExpenseFormValues } from './schema';
import { useSaveExpense } from './hooks';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense: Expense | null;
}

export function ExpenseFormDialog({ open, onOpenChange, expense }: Props) {
  const { currency } = useFormat();
  const save = useSaveExpense();
  const { register, handleSubmit, control, reset, setValue, formState } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: expenseDefaults(expense),
    mode: 'onTouched',
  });
  const errors = formState.errors;

  useEffect(() => {
    if (open) reset(expenseDefaults(expense));
  }, [open, expense, reset]);

  const [status, isRecurring] = useWatch({ control, name: ['status', 'isRecurring'] });

  async function onSubmit(values: ExpenseFormValues) {
    await save.mutateAsync({ id: expense?.id, input: toExpenseInput(values, expense?.amount.currency ?? currency) });
    onOpenChange(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      icon={<Receipt />}
      title={expense ? 'Edit expense' : 'Add an expense'}
      description="Track a bill or purchase. Unpaid items are planned obligations; paid items reduce available cash."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="expense-form" loading={save.isPending}>
            {expense ? 'Save changes' : 'Add expense'}
          </Button>
        </>
      }
    >
      <form id="expense-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Field label="Title" required error={errors.title?.message} hint="e.g. “House rent”, “DESCO electricity bill”">
          {(p) => <Input {...p} {...register('title')} placeholder="What is it for?" autoComplete="off" />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category" required error={errors.category?.message}>
            {(p) => (
              <Select {...p} {...register('category')}>
                {CATEGORY_LIST.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Amount" required error={errors.amount?.message}>
            {(p) => <Input {...p} {...register('amount')} inputMode="decimal" placeholder="25000" leading={expense?.amount.currency ?? currency} />}
          </Field>
        </div>

        <Controller
          control={control}
          name="status"
          render={({ field }) => (
            <div>
              <p className="mb-1.5 text-[13px] font-medium text-fg">Payment status</p>
              <Segmented
                fullWidth
                size="md"
                label="Payment status"
                value={field.value}
                onChange={(v) => {
                  field.onChange(v);
                  if (v === 'paid') setValue('paidDate', todayISO());
                }}
                options={[
                  { value: 'unpaid', label: 'Planned / unpaid' },
                  { value: 'paid', label: 'Already paid' },
                ]}
              />
            </div>
          )}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Due date" required error={errors.dueDate?.message}>
            {(p) => <Input {...p} type="date" {...register('dueDate')} />}
          </Field>
          <AnimatePresence initial={false}>
            {status === 'paid' && (
              <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }}>
                <Field label="Paid on" required error={errors.paidDate?.message}>
                  {(p) => <Input {...p} type="date" {...register('paidDate')} />}
                </Field>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="rounded-2xl border border-line bg-surface-2/50 p-4">
          <Controller
            control={control}
            name="isRecurring"
            render={({ field }) => (
              <Checkbox
                checked={field.value}
                onChange={field.onChange}
                label="This is a recurring commitment"
                description="Mark rent, tuition, utilities or instalments that repeat on a schedule."
              />
            )}
          />
          <AnimatePresence initial={false}>
            {isRecurring && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <div className="pt-4">
                  <Field label="Repeats">
                    {(p) => (
                      <Select {...p} {...register('recurrence')}>
                        {Object.entries(RECURRENCE_LABEL).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <Field label="Note" optional error={errors.note?.message}>
          {(p) => <Textarea {...p} {...register('note')} rows={2} placeholder="Optional details" />}
        </Field>
        <p className="text-xs leading-5 text-fg-subtle">Categories are always chosen by you. ArthoGyan never auto-classifies expenses.</p>
      </form>
    </Dialog>
  );
}
