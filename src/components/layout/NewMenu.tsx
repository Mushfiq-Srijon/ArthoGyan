import { useNavigate } from 'react-router-dom';
import { FlaskConical, Plus, Receipt, Send, Target } from 'lucide-react';
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from '@/components/ui/Menu';
import { buttonClasses } from '@/components/ui/Button';
import { useQuickActions } from '@/app/QuickActions';

/** Global quick actions in the top bar: available on every page. */
export function NewMenu() {
  const { openRemittance, openExpense, openGoal } = useQuickActions();
  const navigate = useNavigate();
  return (
    <Menu>
      <MenuTrigger className={buttonClasses('primary', 'sm', 'px-2.5 sm:px-3')} aria-label="Quick actions">
        <Plus className="size-4" aria-hidden />
        <span className="hidden sm:inline">New</span>
      </MenuTrigger>
      <MenuContent className="w-64">
        <MenuLabel>Quick actions</MenuLabel>
        <MenuItem icon={<Send />} onSelect={() => openRemittance()} description="Received or expected money">
          Add transfer
        </MenuItem>
        <MenuItem icon={<Receipt />} onSelect={() => openExpense()} description="A bill, purchase or obligation">
          Add expense
        </MenuItem>
        <MenuItem icon={<Target />} onSelect={() => openGoal()} description="A target, date and monthly amount">
          Create savings goal
        </MenuItem>
        <MenuSeparator />
        <MenuItem icon={<FlaskConical />} onSelect={() => navigate('/simulator')} description="Test a late or smaller transfer">
          Run a scenario
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
