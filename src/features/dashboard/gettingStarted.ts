import { useCallback, useEffect, useState } from 'react';

/** First-visit checklist state. Per-browser convenience only, so localStorage is enough. */
const KEY = 'arthogyan-getting-started';
const EVENT = 'arthogyan-getting-started-change';

interface State {
  done: string[];
  hidden: boolean;
}

function read(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { done: [], hidden: false, ...(JSON.parse(raw) as Partial<State>) };
  } catch {
    /* storage unavailable */
  }
  return { done: [], hidden: false };
}

function write(s: State) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useGettingStarted() {
  const [state, setState] = useState<State>(read);

  useEffect(() => {
    const sync = () => setState(read());
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);

  const markDone = useCallback((id: string) => {
    const cur = read();
    if (!cur.done.includes(id)) write({ ...cur, done: [...cur.done, id] });
  }, []);
  const setHidden = useCallback((hidden: boolean) => write({ ...read(), hidden }), []);
  const restart = useCallback(() => write({ done: [], hidden: false }), []);

  return { ...state, markDone, setHidden, restart };
}
