import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { Ellipsis } from 'lucide-react';
import { Sheet } from '@/components/ui/Dialog';
import { HouseholdCard, NavList } from './Sidebar';
import { Logo } from './Logo';
import { NAV_ITEMS, navItemFor } from './nav';
import { cn } from '@/lib/cn';

export function MobileDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} side="left" title="Navigation" hideHeader widthClass="max-w-[300px]">
      <div className="flex h-full flex-col">
        <div className="flex h-16 items-center px-5">
          <Logo />
        </div>
        <div className="px-4 pb-4">
          <HouseholdCard />
        </div>
        <div className="flex-1 px-4 pb-6">
          <NavList layoutGroup="drawer" onNavigate={() => onOpenChange(false)} />
        </div>
        <p className="border-t border-line px-5 py-4 text-xs leading-4 text-fg-subtle">
          Demo workspace · fictional household and sample figures for Hackathon Round 1.
        </p>
      </div>
    </Sheet>
  );
}

/** Phone bottom navigation with the most-used destinations plus a “More” drawer trigger. */
export function MobileTabBar({ onMore }: { onMore: () => void }) {
  const { pathname } = useLocation();
  const active = navItemFor(pathname);
  const items = NAV_ITEMS.filter((n) => n.mobilePrimary).slice(0, 4);
  return (
    <nav
      aria-label="Primary"
      className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-around px-2">
        {items.map((item) => {
          const isActive = active?.to === item.to;
          const Icon = item.icon;
          return (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                className={cn('relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium', isActive ? 'text-primary' : 'text-fg-subtle')}
              >
                {isActive && (
                  <motion.span layoutId="tab-active" className="absolute top-0 h-[3px] w-8 rounded-b-full bg-primary" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />
                )}
                <Icon className="size-5" aria-hidden />
                {item.label}
              </NavLink>
            </li>
          );
        })}
        <li className="flex-1">
          <button type="button" onClick={onMore} className="flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-medium text-fg-subtle">
            <Ellipsis className="size-5" aria-hidden />
            More
          </button>
        </li>
      </ul>
    </nav>
  );
}
