import { useCallback, useEffect, useState } from 'react';

/**
 * “Large text” option for people who find small text hard to read.
 * Stored per device (like the theme) and applied before first paint by index.html,
 * so the page never jumps from small to large text while loading.
 */
export type TextSize = 'normal' | 'large';
const KEY = 'arthogyan-text-size';
const EVENT = 'arthogyan-text-size-change';

function current(): TextSize {
  return document.documentElement.classList.contains('text-large') ? 'large' : 'normal';
}

export function setTextSize(size: TextSize) {
  document.documentElement.classList.toggle('text-large', size === 'large');
  try {
    localStorage.setItem(KEY, size);
  } catch {
    /* storage unavailable: the choice lasts until the page is closed */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useTextSize() {
  const [size, setSize] = useState<TextSize>(current);
  useEffect(() => {
    const sync = () => setSize(current());
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  const update = useCallback((s: TextSize) => setTextSize(s), []);
  return [size, update] as const;
}
