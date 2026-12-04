import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, RotateCcw, Settings, UserRound } from 'lucide-react';
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from '@/components/ui/Menu';
import { ConfirmDialog } from '@/components/feedback/States';
import { useHouseholdContext } from '@/hooks/useHousehold';
import { useResetDemo } from '@/hooks/useResetDemo';
import { NAV_ITEMS } from './nav';

export function ProfileMenu() {
  const navigate = useNavigate();
  const { data } = useHouseholdContext();
  const reset = useResetDemo();
  const [confirm, setConfirm] = useState(false);
  const name = data?.user.displayName ?? 'Demo user';
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2);
  const hasSettings = NAV_ITEMS.some((n) => n.to === '/settings');

  return (
    <>
      <Menu>
        <MenuTrigger
          className="flex h-10 items-center gap-2 rounded-control pl-1 pr-1 transition-colors hover:bg-surface-2 sm:pr-2.5"
          aria-label={`Account menu for ${name}`}
        >
          <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-primary to-navy text-xs font-semibold text-white">
            {initials}
          </span>
          <span className="hidden text-left sm:block">
            <span className="block text-[13px] font-semibold leading-4 text-fg">{name}</span>
            <span className="block text-[11px] leading-4 text-fg-subtle">Household planner</span>
          </span>
        </MenuTrigger>
        <MenuContent className="w-64">
          <MenuLabel>
            <span className="flex items-center gap-2 text-fg">
              <UserRound className="size-4 text-fg-subtle" aria-hidden />
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-semibold">{name}</span>
                <span className="block truncate text-xs font-normal text-fg-subtle">Demo profile · no real account</span>
              </span>
            </span>
          </MenuLabel>
          <MenuSeparator />
          {hasSettings && (
            <MenuItem icon={<Settings />} onSelect={() => navigate('/settings')}>
              Settings
            </MenuItem>
          )}
          <MenuItem icon={<RotateCcw />} onSelect={() => setConfirm(true)} description="Restore the original sample data">
            Reset demo data
          </MenuItem>
          <MenuSeparator />
          <MenuItem icon={<LogOut />} onSelect={() => navigate('/')}>
            Exit demo
          </MenuItem>
        </MenuContent>
      </Menu>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Reset demo data?"
        tone="primary"
        confirmLabel="Reset data"
        loading={reset.isPending}
        description="Every transfer, expense, budget, goal, scenario and assistant conversation you added or changed will be replaced with the original sample household. This only affects data stored in this browser."
        onConfirm={() => reset.mutate(undefined, { onSettled: () => setConfirm(false) })}
      />
    </>
  );
}
