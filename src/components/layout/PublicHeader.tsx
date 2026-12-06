import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, LifeBuoy, LogIn } from 'lucide-react';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';
import { ButtonLink } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

const LINKS = [
  { href: '/#features', label: 'Features' },
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/help', label: 'User guide' },
  { href: '/#faq', label: 'FAQ' },
];

/** Header for the public pages (Home and User guide). */
export function PublicHeader() {
  const { pathname } = useLocation();
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-bg/85 backdrop-blur-xl">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2 sm:h-16 sm:flex-nowrap sm:px-6 sm:py-0">
        <Link to="/" aria-label="ArthoGyan home page" className="rounded-lg">
          <Logo />
        </Link>
        <nav aria-label="Home page sections" className="hidden items-center gap-6 text-[15px] font-medium text-fg-muted lg:flex">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className={cn('transition-colors hover:text-fg', pathname === l.href && 'text-primary')}
              aria-current={pathname === l.href ? 'page' : undefined}
            >
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex w-full items-center justify-between gap-1 sm:w-auto sm:shrink-0 sm:justify-end sm:gap-1.5">
          <ThemeToggle />
          <ButtonLink to="/help" variant="ghost" size="sm" leftIcon={<LifeBuoy className="size-4" />} className="max-sm:size-8 max-sm:px-0 lg:hidden" aria-label="User guide">
            <span className="max-sm:sr-only">Guide</span>
          </ButtonLink>
          <ButtonLink to="/login" variant="ghost" size="sm" leftIcon={<LogIn className="size-4" />}>
            Sign in
          </ButtonLink>
          <ButtonLink to="/dashboard" size="sm" rightIcon={<ArrowRight className="size-3.5" />}>
            Get started
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}
