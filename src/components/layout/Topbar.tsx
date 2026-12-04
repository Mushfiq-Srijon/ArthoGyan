import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Menu as MenuIcon } from 'lucide-react';
import { LogoMark } from './Logo';
import { ThemeToggle } from './ThemeToggle';
import { ProfileMenu } from './ProfileMenu';
import { navItemFor } from './nav';
import { useHouseholdContext } from '@/hooks/useHousehold';
import type { ReactNode } from 'react';

export function Topbar({ onOpenMenu, actions }: { onOpenMenu: () => void; actions?: ReactNode }) {
  const { pathname } = useLocation();
  const item = navItemFor(pathname);
  const { data } = useHouseholdContext();

  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur-xl supports-[backdrop-filter]:bg-bg/70">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center gap-2 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          className="-ml-1.5 grid size-10 place-items-center rounded-control text-fg-muted hover:bg-surface-2 hover:text-fg lg:hidden"
          aria-label="Open navigation menu"
        >
          <MenuIcon className="size-5" />
        </button>
        <Link to="/dashboard" className="lg:hidden" aria-label="ArthoGyan overview">
          <LogoMark className="size-7" />
        </Link>

        <nav aria-label="Breadcrumb" className="ml-1 min-w-0 flex-1 lg:ml-0">
          <ol className="flex min-w-0 items-center gap-1.5 text-sm">
            <li className="hidden truncate text-fg-subtle md:block">{data?.household.name ?? 'Household'}</li>
            <li className="hidden text-fg-subtle md:block" aria-hidden>
              <ChevronRight className="size-3.5" />
            </li>
            <li className="truncate font-semibold text-fg" aria-current="page">
              {item?.label ?? 'ArthoGyan'}
            </li>
          </ol>
        </nav>

        <div className="flex items-center gap-1 sm:gap-1.5">
          {actions}
          <ThemeToggle />
          <div className="mx-1 hidden h-6 w-px bg-line sm:block" aria-hidden />
          <ProfileMenu />
        </div>
      </div>
    </header>
  );
}
