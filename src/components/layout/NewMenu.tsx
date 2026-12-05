import { useNavigate } from 'react-router-dom';
import { FlaskConical, Plus, Receipt, Send, Target } from 'lucide-react';
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from '@/components/ui/Menu';
import { useQuickActions } from '@/app/QuickActions';

/** Global quick actions in the top bar: available on every page. */
export function NewMenu() {
  const { openRemittance, openExpense, openGoal } = useQuickActions();
  const navigate = useNavigate();
  return (
    <Menu>
      <MenuTrigger
        className="flex h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-control bg-primary px-2 text-[10px] font-semibold text-primary-fg shadow-xs transition-colors hover:bg-primary-hover sm:h-10 sm:flex-row sm:gap-1.5 sm:px-3.5 sm:text-[13px]"
        aria-label="New: add money, a bill or a goal"
      >
        <Plus className="size-[18px]" aria-hidden />
        <span aria-hidden>New</span>
      </MenuTrigger>
      <MenuContent className="w-72">
        <MenuLabel>What do you want to add?</MenuLabel>
        <MenuItem icon={<Send />} onSelect={() => openRemittance()} description="Money received or still coming">
          Add money from abroad
        </MenuItem>
        <MenuItem icon={<Receipt />} onSelect={() => openExpense()} description="Rent, groceries, school fees…">
          Add a bill or expense
        </MenuItem>
        <MenuItem icon={<Target />} onSelect={() => openGoal()} description="Something you are saving for">
          Create a savings goal
        </MenuItem>
        <MenuSeparator />
        <MenuItem icon={<FlaskConical />} onSelect={() => navigate('/simulator')} description="What if money comes late or less?">
          Check what if
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
