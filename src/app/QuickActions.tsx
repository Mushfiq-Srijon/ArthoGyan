import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Expense, Remittance, SavingsGoal } from '@/types/domain';
import { RemittanceFormDialog } from '@/features/remittances/RemittanceFormDialog';
import { ExpenseFormDialog } from '@/features/expenses/ExpenseFormDialog';
import { GoalFormDialog } from '@/features/goals/GoalFormDialog';

/**
 * Global quick actions (blueprint §3): add a transfer, an expense or a goal from anywhere.
 * One instance of each form dialog lives at the shell level and is reused by every page.
 */
interface QuickActionsValue {
  openRemittance: (r?: Remittance | null) => void;
  openExpense: (e?: Expense | null) => void;
  openGoal: (g?: SavingsGoal | null) => void;
}

const QuickActionsContext = createContext<QuickActionsValue | null>(null);

type DialogState =
  | { kind: 'remittance'; record: Remittance | null }
  | { kind: 'expense'; record: Expense | null }
  | { kind: 'goal'; record: SavingsGoal | null }
  | null;

export function QuickActionsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DialogState>(null);
  const [lastRemittance, setLastRemittance] = useState<Remittance | null>(null);
  const [lastExpense, setLastExpense] = useState<Expense | null>(null);
  const [lastGoal, setLastGoal] = useState<SavingsGoal | null>(null);

  const openRemittance = useCallback((r: Remittance | null = null) => {
    setLastRemittance(r);
    setState({ kind: 'remittance', record: r });
  }, []);
  const openExpense = useCallback((e: Expense | null = null) => {
    setLastExpense(e);
    setState({ kind: 'expense', record: e });
  }, []);
  const openGoal = useCallback((g: SavingsGoal | null = null) => {
    setLastGoal(g);
    setState({ kind: 'goal', record: g });
  }, []);

  const value = useMemo(() => ({ openRemittance, openExpense, openGoal }), [openRemittance, openExpense, openGoal]);
  const close = (open: boolean) => !open && setState(null);

  return (
    <QuickActionsContext.Provider value={value}>
      {children}
      {/* Keep the last record while the closing animation runs so the form does not flash empty. */}
      <RemittanceFormDialog open={state?.kind === 'remittance'} onOpenChange={close} remittance={state?.kind === 'remittance' ? state.record : lastRemittance} />
      <ExpenseFormDialog open={state?.kind === 'expense'} onOpenChange={close} expense={state?.kind === 'expense' ? state.record : lastExpense} />
      <GoalFormDialog open={state?.kind === 'goal'} onOpenChange={close} goal={state?.kind === 'goal' ? state.record : lastGoal} />
    </QuickActionsContext.Provider>
  );
}

export function useQuickActions() {
  const ctx = useContext(QuickActionsContext);
  if (!ctx) throw new Error('useQuickActions must be used inside QuickActionsProvider');
  return ctx;
}
