import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ALargeSmall, Ellipsis, LogOut, Moon, RotateCcw, Sun } from 'lucide-react';
import { useTextSize } from '@/app/providers/textSize';
import { Sheet } from '@/components/ui/Dialog';
import { ConfirmDialog } from '@/components/feedback/States';
import { useTheme } from '@/app/providers/ThemeProvider';
import { useResetDemo } from '@/hooks/useResetDemo';
import { HomeLink, HouseholdCard, NavList } from './Sidebar';
import { Logo } from './Logo';
import { NAV_ITEMS, navItemFor } from './nav';
import { cn } from '@/lib/cn';

export function MobileDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { theme, toggleTheme } = useTheme();
  const [textSize, setTextSize] = useTextSize();
  const navigate = useNavigate();
  const reset = useResetDemo();
  const [confirm, setConfirm] = useState(false);
  const close = () => onOpenChange(false);
  const row = 'flex h-12 w-full items-center gap-3 rounded-[11px] px-3 text-[14.5px] font-medium text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg';

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange} side="left" title="All pages" hideHeader widthClass="max-w-[320px]">
        <div className="flex h-full flex-col">
          <div className="flex h-20 shrink-0 items-center px-5 pt-2">
            <Logo />
          </div>
          <div className="space-y-2 px-4 pb-4">
            <HouseholdCard />
            <HomeLink onNavigate={close} />
          </div>
          <div className="flex-1 px-4 pb-4">
            <NavList layoutGroup="drawer" onNavigate={close} detailed />
          </div>
          <div className="space-y-0.5 border-t border-line px-4 py-3">
            <button type="button" className={row} onClick={() => toggleTheme()}>
              {theme === 'dark' ? <Sun className="size-[18px]" aria-hidden /> : <Moon className="size-[18px]" aria-hidden />}
              {theme === 'dark' ? 'Switch to light colours' : 'Switch to dark colours'}
            </button>
            <button type="button" className={row} onClick={() => setTextSize(textSize === 'large' ? 'normal' : 'large')} aria-pressed={textSize === 'large'}>
              <ALargeSmall className="size-[18px]" aria-hidden />
              {textSize === 'large' ? 'Use normal text size' : 'Make text larger'}
            </button>
            <button type="button" className={row} onClick={() => setConfirm(true)}>
              <RotateCcw className="size-[18px]" aria-hidden />
              Reset demo data
            </button>
            <button
              type="button"
              className={row}
              onClick={() => {
                close();
                navigate('/');
              }}
            >
              <LogOut className="size-[18px]" aria-hidden />
              Exit demo
            </button>
            <p className="px-3 pt-2 text-xs leading-4 text-fg-subtle">A sample family with made-up figures. Nothing here is real money.</p>
          </div>
        </div>
      </Sheet>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Start again with the sample family?"
        tone="primary"
        confirmLabel="Yes, reset"
        loading={reset.isPending}
        description="Everything you added or changed will be replaced with the original sample family. This only affects data in this browser."
        onConfirm={() =>
          reset.mutate(undefined, {
            onSettled: () => {
              setConfirm(false);
              close();
            },
          })
        }
      />
    </>
  );
}

/** Phone bottom navigation with the most-used destinations plus a “More” drawer trigger. */
export function MobileTabBar({ onMore }: { onMore: () => void }) {
  const { pathname } = useLocation();
  const active = navItemFor(pathname);
  const items = NAV_ITEMS.filter((n) => n.mobilePrimary).slice(0, 4);
  return (
    <nav
      aria-label="Main pages"
      className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-around px-1">
        {items.map((item) => {
          const isActive = active?.to === item.to;
          const Icon = item.icon;
          return (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                className={cn('relative flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold', isActive ? 'text-primary' : 'text-fg-muted')}
              >
                {isActive && (
                  <motion.span layoutId="tab-active" className="absolute top-0 h-[3px] w-10 rounded-b-full bg-primary" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />
                )}
                <Icon className="size-[22px]" aria-hidden />
                {item.short ?? item.label}
              </NavLink>
            </li>
          );
        })}
        <li className="flex-1">
          <button type="button" onClick={onMore} className="flex h-16 w-full flex-col items-center justify-center gap-1 text-xs font-semibold text-fg-muted" aria-label="More: all pages, settings and help">
            <Ellipsis className="size-[22px]" aria-hidden />
            More
          </button>
        </li>
      </ul>
    </nav>
  );
}
