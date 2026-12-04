import { ArrowLeft, Compass } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { Logo } from '@/components/layout/Logo';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className="grid min-h-dvh place-items-center bg-bg px-6">
      <div className="max-w-md text-center">
        <Logo className="mb-10 justify-center" />
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary">
          <Compass className="size-6" aria-hidden />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-fg">This page doesn’t exist</h1>
        <p className="mt-2 text-sm leading-6 text-fg-muted">The link may be mistyped or the page may have moved. Your household data is unaffected.</p>
        <div className="mt-6 flex justify-center gap-2">
          <ButtonLink to="/dashboard" leftIcon={<ArrowLeft className="size-4" />}>
            Back to overview
          </ButtonLink>
          <ButtonLink to="/" variant="secondary">
            Home
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
