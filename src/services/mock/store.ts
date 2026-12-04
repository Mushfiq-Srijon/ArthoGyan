import type { DemoDataset } from '@/types/domain';
import { DATASET_VERSION, DEFAULT_SETTINGS, generateSeed } from '@/data/seed';
import { todayISO } from '@/lib/dates';

/**
 * Local demo store. Holds the single seeded dataset in memory and persists it to
 * localStorage so edits survive reloads. This simulates a backend for Round 1 only.
 */

const STORAGE_KEY = 'arthogyan-demo-data';

let dataset: DemoDataset | null = null;

function readStorage(): DemoDataset | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoDataset;
    if (parsed.version !== DATASET_VERSION) return null;
    parsed.settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
    return parsed;
  } catch {
    return null;
  }
}

export function getDataset(): DemoDataset {
  if (!dataset) {
    dataset = readStorage() ?? generateSeed(todayISO());
    persist();
  }
  return dataset;
}

export function persist() {
  if (!dataset) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dataset));
  } catch {
    // Storage may be unavailable (private mode); the demo keeps working in memory.
  }
}

export function mutate<T>(fn: (d: DemoDataset) => T): T {
  const result = fn(getDataset());
  persist();
  return result;
}

export function resetDataset() {
  dataset = generateSeed(todayISO());
  persist();
}

let counter = 0;
export function newId(prefix: string) {
  counter += 1;
  const rand = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${rand}${counter}`;
}

/** Simulated network latency so loading states are visible and realistic. */
export function latency(ms = 260) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export class NotFoundError extends Error {
  constructor(what: string) {
    super(`${what} was not found.`);
    this.name = 'NotFoundError';
  }
}
