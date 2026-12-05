import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, CircleCheck, House, LayoutDashboard, Lightbulb, MapPin, MessageCircleQuestion, Search, Wrench, X } from 'lucide-react';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { Accordion } from '@/components/help/Accordion';
import { ButtonLink } from '@/components/ui/Button';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/cn';
import { FAQ, HELP_TOPICS, PROBLEMS, type HelpTopic } from './content';
import { ScreenMap } from './ScreenMap';

function matches(q: string, ...texts: (string | string[] | undefined)[]) {
  if (!q) return true;
  const hay = texts.flat().filter(Boolean).join(' ').toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

/** The User Guide: a practical, searchable manual written for family members, not developers. */
export function HelpPage() {
  useDocumentTitle('User guide');
  const { hash } = useLocation();
  const [query, setQuery] = useState('');
  const q = query.trim();

  const topics = useMemo(() => HELP_TOPICS.filter((t) => matches(q, t.title, t.what, t.why, t.where, t.steps, t.tips)), [q]);
  const faq = useMemo(() => FAQ.filter((f) => matches(q, f.q, f.a)), [q]);
  const problems = useMemo(() => PROBLEMS.filter((p) => matches(q, p.problem, p.solution)), [q]);
  const nothing = topics.length === 0 && faq.length === 0 && problems.length === 0;

  useEffect(() => {
    // Start at the top unless a specific topic was requested (e.g. /help#money).
    if (!hash) {
      window.scrollTo({ top: 0 });
      return;
    }
    const t = window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 200);
    return () => window.clearTimeout(t);
  }, [hash]);

  return (
    <div className="min-h-dvh overflow-x-clip bg-bg">
      <PublicHeader />
      <main id="main">
        <section className="border-b border-line bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <nav aria-label="You are here" className="mb-5 flex items-center gap-1.5 text-sm text-fg-muted">
              <Link to="/" className="inline-flex items-center gap-1.5 rounded-md font-medium hover:text-primary hover:underline">
                <House className="size-4" aria-hidden /> Home
              </Link>
              <span aria-hidden>›</span>
              <span className="font-semibold text-fg" aria-current="page">
                User guide
              </span>
            </nav>
            <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-3xl font-extrabold tracking-tight text-fg sm:text-4xl">
              How to use ArthoGyan
            </motion.h1>
            <p className="mt-3 max-w-2xl text-[17px] leading-7 text-fg-muted">
              Simple, step-by-step instructions for every part of the app. Search for what you want to do, or read from the top.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1 sm:max-w-xl">
                <label htmlFor="help-search" className="sr-only">
                  Search the guide
                </label>
                <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-fg-subtle" aria-hidden />
                <input
                  id="help-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search, e.g. “add a bill” or “late”"
                  className="h-13 w-full rounded-[14px] border border-line-strong bg-bg pl-12 pr-12 text-base text-fg shadow-xs placeholder:text-fg-subtle focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20 [&::-webkit-search-cancel-button]:hidden"
                />
                {query && (
                  <button type="button" onClick={() => setQuery('')} className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-fg-subtle hover:bg-surface-2 hover:text-fg" aria-label="Clear search">
                    <X className="size-4" />
                  </button>
                )}
              </div>
              <ButtonLink to="/dashboard" size="lg" leftIcon={<LayoutDashboard className="size-4" />}>
                Open my dashboard
              </ButtonLink>
            </div>
            <p className="sr-only" aria-live="polite">
              {q ? `${topics.length} guide topics, ${faq.length} questions and ${problems.length} problems match your search.` : ''}
            </p>
          </div>
        </section>

        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[230px_minmax(0,1fr)]">
          <nav aria-label="Guide contents" className="hidden lg:block">
            <div className="sticky top-24">
              <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-fg-subtle">Contents</p>
              <ul className="space-y-0.5">
                {!q && <TocLink href="#screen" label="Know your screen" />}
                {topics.map((t) => (
                  <TocLink key={t.id} href={`#${t.id}`} label={t.title} />
                ))}
                {faq.length > 0 && <TocLink href="#faq" label="Common questions" />}
                {problems.length > 0 && <TocLink href="#problems" label="Problems & solutions" />}
              </ul>
            </div>
          </nav>

          <div className="min-w-0 space-y-12">
            {nothing && (
              <div className="rounded-card border border-line bg-surface p-8 text-center">
                <p className="text-lg font-semibold text-fg">Nothing found for “{q}”</p>
                <p className="mt-1 text-[15px] text-fg-muted">Try a simpler word such as “bill”, “money”, “goal” or “late”.</p>
                <button type="button" onClick={() => setQuery('')} className="mt-4 text-[15px] font-semibold text-primary hover:underline">
                  Show the whole guide
                </button>
              </div>
            )}

            {!q && (
              <section id="screen" className="scroll-mt-24">
                <h2 className="text-2xl font-bold text-fg">Know your screen</h2>
                <p className="mt-1.5 text-[15px] leading-6 text-fg-muted">The same buttons are in the same place on every page.</p>
                <div className="mt-6">
                  <ScreenMap />
                </div>
              </section>
            )}

            {topics.map((t, i) => (
              <TopicSection key={t.id} topic={t} index={i + 1} />
            ))}

            {faq.length > 0 && (
              <section id="faq" className="scroll-mt-24">
                <h2 className="flex items-center gap-2.5 text-2xl font-bold text-fg">
                  <MessageCircleQuestion className="size-6 text-primary" aria-hidden /> Common questions
                </h2>
                <Accordion className="mt-5" items={faq.map((f, i) => ({ id: `faq-${i}`, title: f.q, content: f.a }))} />
              </section>
            )}

            {problems.length > 0 && (
              <section id="problems" className="scroll-mt-24">
                <h2 className="flex items-center gap-2.5 text-2xl font-bold text-fg">
                  <Wrench className="size-6 text-primary" aria-hidden /> Problems & solutions
                </h2>
                <Accordion className="mt-5" items={problems.map((p, i) => ({ id: `p-${i}`, title: p.problem, content: p.solution }))} />
              </section>
            )}

            <section className="flex flex-col items-start gap-4 rounded-[24px] border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div>
                <p className="text-lg font-semibold text-fg">Ready to try it?</p>
                <p className="mt-1 text-[15px] text-fg-muted">Open the sample family and follow the steps above. Nothing you do can harm real money.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <ButtonLink to="/" variant="secondary" size="lg" leftIcon={<House className="size-4" />}>
                  Home
                </ButtonLink>
                <ButtonLink to="/dashboard" size="lg" rightIcon={<ArrowRight className="size-4" />}>
                  Open my dashboard
                </ButtonLink>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

function TocLink({ href, label }: { href: string; label: string }) {
  return (
    <li>
      <a href={href} className="block rounded-[10px] px-3 py-2 text-[14px] font-medium text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg">
        {label}
      </a>
    </li>
  );
}

function InfoRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-fg-muted [&>svg]:size-4" aria-hidden>
        {icon}
      </span>
      <div>
        <p className="text-sm font-semibold text-fg">{label}</p>
        <p className="mt-0.5 text-[15px] leading-6 text-fg-muted">{children}</p>
      </div>
    </div>
  );
}

function TopicSection({ topic: t, index }: { topic: HelpTopic; index: number }) {
  return (
    <motion.section
      id={t.id}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="scroll-mt-24 overflow-hidden rounded-card border border-line bg-surface shadow-xs"
    >
      <header className="flex items-start gap-4 border-b border-line bg-surface-2/40 px-5 py-5 sm:px-7">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary" aria-hidden>
          <t.icon className="size-6" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">Part {index}</p>
          <h2 className="text-xl font-bold text-fg sm:text-2xl">{t.title}</h2>
          <p className="mt-1.5 text-[15px] leading-6 text-fg-muted">{t.what}</p>
        </div>
      </header>
      <div className="grid gap-6 px-5 py-6 sm:px-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <div className="space-y-5">
          <InfoRow icon={<Lightbulb />} label="Why you need it">
            {t.why}
          </InfoRow>
          <InfoRow icon={<MapPin />} label="Where to find it">
            {t.where}
          </InfoRow>
          <InfoRow icon={<CircleCheck />} label="How to check it worked">
            {t.result}
          </InfoRow>
        </div>
        <div>
          <p className="text-sm font-semibold text-fg">Step by step</p>
          <ol className="mt-3 space-y-3">
            {t.steps.map((s, i) => (
              <li key={s} className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-fg" aria-hidden>
                  {i + 1}
                </span>
                <p className="pt-0.5 text-[15px] leading-6 text-fg">{s}</p>
              </li>
            ))}
          </ol>
          {t.tips && t.tips.length > 0 && (
            <div className="mt-5 rounded-2xl border border-info/20 bg-info-soft p-4">
              <p className="text-sm font-semibold text-fg">Good to know</p>
              <ul className="mt-1.5 space-y-1.5">
                {t.tips.map((tip) => (
                  <li key={tip} className="text-[14px] leading-6 text-fg-muted">
                    • {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
      {t.route && (
        <div className={cn('flex justify-end border-t border-line px-5 py-4 sm:px-7')}>
          <ButtonLink to={t.route} variant="soft" rightIcon={<ArrowRight className="size-4" />}>
            {t.routeLabel}
          </ButtonLink>
        </div>
      )}
    </motion.section>
  );
}
