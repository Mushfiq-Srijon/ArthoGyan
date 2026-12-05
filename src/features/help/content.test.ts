import { describe, expect, it } from 'vitest';
import { FAQ, GLOSSARY, HELP_TOPICS, PROBLEMS } from './content';
import { NAV_ITEMS } from '@/components/layout/nav';

describe('user guide content', () => {
  it('links every guide topic to a page that exists in the app', () => {
    const pages = new Set([...NAV_ITEMS.map((n) => n.to), '/login']);
    for (const t of HELP_TOPICS) if (t.route) expect(pages.has(t.route), `${t.id} → ${t.route}`).toBe(true);
  });

  it('gives every topic numbered steps, a short version and a way to check the result', () => {
    const ids = new Set<string>();
    for (const t of HELP_TOPICS) {
      expect(ids.has(t.id)).toBe(false);
      ids.add(t.id);
      expect(t.steps.length).toBeGreaterThanOrEqual(3);
      expect(t.quick.length).toBeGreaterThanOrEqual(2);
      expect(t.result.length).toBeGreaterThan(10);
    }
  });

  it('covers every page in the menu with a guide topic', () => {
    const routed = new Set(HELP_TOPICS.map((t) => t.route));
    for (const n of NAV_ITEMS) if (n.to !== '/help') expect(routed.has(n.to), n.label).toBe(true);
  });

  it('has questions, problems and glossary entries written out in full', () => {
    expect(FAQ.length).toBeGreaterThanOrEqual(6);
    expect(PROBLEMS.length).toBeGreaterThanOrEqual(5);
    for (const g of Object.values(GLOSSARY)) expect(g.text.length).toBeGreaterThan(20);
  });
});
