import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { ArrowLeft, RefreshCw, TriangleAlert } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Logo } from '@/components/layout/Logo';
import { NotFoundPage } from './NotFoundPage';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/** Shown when a screen throws while rendering or loading — instead of a blank page or a developer stack trace. */
export function RouteErrorPage({ inline }: { inline?: boolean }) {
  const error = useRouteError();
  useDocumentTitle('Something went wrong');
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;
  // A failed lazy chunk usually means a new build was deployed; a reload fetches it.
  const chunkFailed = error instanceof Error && /dynamically imported module|Loading chunk|Importing a module script failed/i.test(error.message);
  if (import.meta.env.DEV) console.error(error);

  return (
    <div className={inline ? 'grid place-items-center rounded-card border border-line bg-surface px-6 py-16' : 'grid min-h-dvh place-items-center bg-bg px-6'}>
      <div role="alert" className="max-w-md text-center">
        {!inline && <Logo className="mb-10 justify-center" />}
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-negative-soft text-negative">
          <TriangleAlert className="size-6" aria-hidden />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-fg">{chunkFailed ? 'A newer version is available' : 'This screen could not be shown'}</h1>
        <p className="mt-2 text-sm leading-6 text-fg-muted">
          {chunkFailed
            ? 'Reload to get the latest version of ArthoGyan.'
            : 'Something unexpected happened while displaying this page. Your household data in this browser has not been changed.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button leftIcon={<RefreshCw className="size-4" />} onClick={() => window.location.reload()}>
            Reload
          </Button>
          <ButtonLink to="/dashboard" variant="secondary" leftIcon={<ArrowLeft className="size-4" />} reloadDocument>
            Back to overview
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
