import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, House, LifeBuoy, Menu as MenuIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { ThemeToggle } from './ThemeToggle';
import { ProfileMenu } from './ProfileMenu';
import { navItemFor } from './nav';
import { cn } from '@/lib/cn';

/** Icon + text button. On phones the text sits under the icon so the label is never dropped. */
export function LabeledIconLink({ to, icon, label, className, current }: { to: string; icon: ReactNode; label: string; className?: string; current?: boolean }) {
  return (
    <Link
      to={to}
      aria-current={current ? 'page' : undefined}
      className={cn(
        'flex h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-control px-1.5 text-[10px] font-semibold text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg',
        'sm:h-10 sm:flex-row sm:gap-2 sm:border sm:border-line sm:bg-surface sm:px-3 sm:text-[13px] sm:shadow-xs',
        className,
      )}
    >
      <span className="[&>svg]:size-[18px]" aria-hidden>
        {icon}
      </span>
      {label}
    </Link>
  );
}

export function Topbar({ onOpenMenu, actions }: { onOpenMenu: () => void; actions?: ReactNode }) {
  const { pathname } = useLocation();
  const item = navItemFor(pathname);
  const onDashboard = item?.to === '/dashboard';

  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-xl supports-[backdrop-filter]:bg-bg/75">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center gap-1.5 px-3 sm:gap-2 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          className="flex h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-control text-[10px] font-semibold text-fg-muted hover:bg-surface-2 hover:text-fg lg:hidden"
          aria-label="Open menu with all pages"
        >
          <MenuIcon className="size-5" aria-hidden />
          <span aria-hidden>Menu</span>
        </button>

        <LabeledIconLink to="/" icon={<House />} label="Home" />

        <nav aria-label="You are here" className="min-w-0 flex-1">
          <ol className="flex min-w-0 items-center gap-1.5 text-sm">
            {!onDashboard && (
              <>
                <li className="hidden md:block" aria-hidden>
                  <ChevronRight className="size-4 text-fg-subtle" />
                </li>
                <li className="hidden md:block">
                  <Link to="/dashboard" className="rounded-md px-1 font-medium text-fg-muted hover:text-primary hover:underline">
                    Dashboard
                  </Link>
                </li>
              </>
            )}
            <li className="hidden sm:block" aria-hidden>
              <ChevronRight className="size-4 text-fg-subtle" />
            </li>
            <li className="truncate pl-1 font-semibold text-fg sm:pl-0" aria-current="page">
              {item?.label ?? 'ArthoGyan'}
            </li>
          </ol>
        </nav>

        <div className="flex items-center gap-1 sm:gap-1.5">
          <LabeledIconLink to="/help" icon={<LifeBuoy />} label="Help" current={pathname === '/help'} />
          {actions}
          <ThemeToggle className="hidden sm:grid" />
          <div className="mx-1 hidden h-6 w-px bg-line sm:block" aria-hidden />
          <div className="hidden sm:block">
            <ProfileMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
