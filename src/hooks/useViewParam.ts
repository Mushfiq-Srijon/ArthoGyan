import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/** Keeps the id of an open detail panel in the URL (?view=id) so it can be deep-linked and closed with Back. */
export function useViewParam() {
  const [params, setParams] = useSearchParams();
  const viewId = params.get('view');
  const open = useCallback(
    (id: string) =>
      setParams((p) => {
        p.set('view', id);
        return p;
      }),
    [setParams],
  );
  const close = useCallback(
    () =>
      setParams(
        (p) => {
          p.delete('view');
          return p;
        },
        { replace: true },
      ),
    [setParams],
  );
  return { viewId, open, close };
}
