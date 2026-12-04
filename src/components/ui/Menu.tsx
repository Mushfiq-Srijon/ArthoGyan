import * as DM from '@radix-ui/react-dropdown-menu';
import * as PP from '@radix-ui/react-popover';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

const panel =
  'z-50 min-w-52 origin-[var(--radix-dropdown-menu-content-transform-origin)] rounded-[14px] border border-line bg-surface p-1.5 shadow-md data-[state=open]:animate-[menu-in_160ms_cubic-bezier(0.2,0.9,0.3,1.2)] data-[state=closed]:animate-[menu-out_110ms_ease-in]';

export const Menu = DM.Root;
export const MenuTrigger = DM.Trigger;

export function MenuContent({ children, align = 'end', className }: { children: ReactNode; align?: 'start' | 'end' | 'center'; className?: string }) {
  return (
    <DM.Portal>
      <DM.Content align={align} sideOffset={8} collisionPadding={12} className={cn(panel, className)}>
        {children}
      </DM.Content>
    </DM.Portal>
  );
}

interface MenuItemProps {
  icon?: ReactNode;
  children: ReactNode;
  onSelect?: () => void;
  tone?: 'default' | 'danger';
  shortcut?: string;
  description?: string;
}

export function MenuItem({ icon, children, onSelect, tone = 'default', shortcut, description }: MenuItemProps) {
  return (
    <DM.Item
      onSelect={onSelect}
      className={cn(
        'flex cursor-pointer select-none items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-sm outline-none transition-colors data-[highlighted]:bg-surface-2 [&_svg]:size-4 [&_svg]:shrink-0',
        tone === 'danger' ? 'text-negative' : 'text-fg',
      )}
    >
      {icon && <span className={cn(tone === 'danger' ? 'text-negative' : 'text-fg-subtle')}>{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block">{children}</span>
        {description && <span className="block text-xs text-fg-subtle">{description}</span>}
      </span>
      {shortcut && <kbd className="text-[11px] text-fg-subtle">{shortcut}</kbd>}
    </DM.Item>
  );
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <DM.Label className="px-2.5 pb-1 pt-1.5 text-xs font-medium text-fg-subtle">{children}</DM.Label>;
}

export function MenuSeparator() {
  return <DM.Separator className="-mx-1.5 my-1.5 h-px bg-line" />;
}

export const Popover = PP.Root;
export const PopoverTrigger = PP.Trigger;
export const PopoverClose = PP.Close;

export function PopoverContent({ children, className, align = 'end' }: { children: ReactNode; className?: string; align?: 'start' | 'end' | 'center' }) {
  return (
    <PP.Portal>
      <PP.Content
        align={align}
        sideOffset={8}
        collisionPadding={12}
        className={cn(
          'z-50 origin-[var(--radix-popover-content-transform-origin)] rounded-[16px] border border-line bg-surface shadow-lg data-[state=open]:animate-[menu-in_180ms_cubic-bezier(0.2,0.9,0.3,1.2)] data-[state=closed]:animate-[menu-out_110ms_ease-in]',
          className,
        )}
      >
        {children}
      </PP.Content>
    </PP.Portal>
  );
}
