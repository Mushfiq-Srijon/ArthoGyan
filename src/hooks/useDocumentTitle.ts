import { useEffect } from 'react';

export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · ArthoGyan` : 'ArthoGyan — Remittance & Household Financial Planning';
  }, [title]);
}
