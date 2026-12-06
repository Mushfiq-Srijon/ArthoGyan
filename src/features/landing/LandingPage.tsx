import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  CircleHelp,
  ClipboardList,
  Eye,
  FileText,
  FlaskConical,
  HandHeart,
  House,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  PiggyBank,
  Plane,
  Receipt,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { ButtonLink } from '@/components/ui/Button';
import { Accordion } from '@/components/help/Accordion';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { FAQ, HELP_TOPICS } from '@/features/help/content';
import { HeroSimulator } from './HeroSimulator';

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const } },
};
const inView = { initial: 'hidden', whileInView: 'show', viewport: { once: true, margin: '-60px' } } as const;

interface Feature {
  icon: LucideIcon;
  name: string;
  text: string;
  canDo: string;
  to: string;
  action: string;
}

const FEATURE_GROUPS: { title: string; subtitle: string; items: Feature[] }[] = [
  {
    title: 'Everyday',
    subtitle: 'What most families use every week',
    items: [
      { icon: LayoutDashboard, name: 'Dashboard', text: 'See the family’s money today on one screen.', canDo: 'Check money available, money still coming and bills due soon.', to: '/dashboard', action: 'Open dashboard' },
      { icon: Send, name: 'Money from abroad', text: 'Keep a list of money sent by family abroad.', canDo: 'Record money received, expected or late — and from whom.', to: '/remittances', action: 'See money received' },
      { icon: Receipt, name: 'Bills & expenses', text: 'Rent, groceries, school fees, medicine and more.', canDo: 'Add bills, mark them paid and see what is still due.', to: '/expenses', action: 'See bills' },
    ],
  },
  {
    title: 'Plan ahead',
    subtitle: 'Get ready before money is late',
    items: [
      { icon: FlaskConical, name: 'What-if check', text: 'What happens if the money comes late or is smaller?', canDo: 'See which bills are at risk and how big the gap could be.', to: '/simulator', action: 'Try a what-if check' },
      { icon: ClipboardList, name: 'Monthly plan', text: 'Decide how this month’s money will be used.', canDo: 'Split income into essentials, other spending and savings.', to: '/budget', action: 'Make a plan' },
      { icon: Target, name: 'Savings goals', text: 'Save for Eid, college admission or emergencies.', canDo: 'Track progress and see if your monthly saving is enough.', to: '/goals', action: 'See goals' },
    ],
  },
  {
    title: 'Understand',
    subtitle: 'Explanations and summaries',
    items: [
      { icon: Sparkles, name: 'Ask the assistant', text: 'Ask questions in simple words (demo).', canDo: 'Get clear answers based on your own numbers.', to: '/assistant', action: 'Ask a question' },
      { icon: FileText, name: 'Reports', text: 'Summaries of 3, 6 or 12 months.', canDo: 'See where money went, print it or save it as a file.', to: '/reports', action: 'See reports' },
      { icon: Eye, name: 'Family abroad view', text: 'What the person sending money would see.', canDo: 'Show upcoming needs around their next transfer.', to: '/sender-view', action: 'Open this view' },
    ],
  },
];

const STEPS = [
  { icon: House, title: 'Open your family', text: 'Press “Get started”. A sample family is ready — no account or password needed.' },
  { icon: Send, title: 'Record money and bills', text: 'Add money received from abroad and the bills you need to pay.' },
  { icon: FlaskConical, title: 'Check “what if”', text: 'See what happens if the next transfer is late or smaller.' },
  { icon: HandHeart, title: 'Decide calmly', text: 'Know early which bills could be a problem and plan for them.' },
];

const AUDIENCE = [
  { icon: Users, title: 'Families in Bangladesh', text: 'Parents and families who receive money from children or relatives working abroad.' },
  { icon: Receipt, title: 'The person who pays the bills', text: 'Whoever looks after rent, school fees, groceries and savings at home.' },
  { icon: Plane, title: 'Family members abroad', text: 'People who send money home and want to know what the family needs.' },
];

export function LandingPage() {
  useDocumentTitle('');
  useEffect(() => {
    // Coming back from the app or the guide should start at the top, unless a section was linked.
    if (!window.location.hash) window.scrollTo({ top: 0 });
  }, []);
  return (
    <div className="min-h-dvh overflow-x-clip bg-bg">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-fg"
      >
        Skip to content
      </a>
      <PublicHeader />

      <main id="main">
        {/* A. Welcome */}
        <section className="relative">
          <div className="bg-dots pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)] opacity-60" aria-hidden />
          <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[56rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" aria-hidden />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pb-24 lg:pt-20">
            <motion.div variants={{ show: { transition: { staggerChildren: 0.07 } } }} initial="hidden" animate="show">
              <motion.p variants={fadeUp} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] font-medium text-fg-muted shadow-xs">
                <span className="size-2 rounded-full bg-positive-strong" aria-hidden />
                For families who receive money from abroad
              </motion.p>
              <motion.h1 variants={fadeUp} className="text-balance mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight text-fg sm:text-5xl lg:text-[54px]">
                Plan your household around remittances <span className="text-primary">even when the transfer is late.</span>
              </motion.h1>
              <motion.p variants={fadeUp} className="mt-5 max-w-xl text-[17px] leading-8 text-fg-muted sm:text-lg">
                Track money sent from abroad, household bills, and savings in one place. See early if a delayed or smaller transfer could leave you short, and compare what to do about it.
              </motion.p>
              <motion.div variants={fadeUp} className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <ButtonLink to="/dashboard" size="lg" rightIcon={<ArrowRight className="size-4" />}>
                  Get started
                </ButtonLink>
                <ButtonLink to="/help" size="lg" variant="secondary" leftIcon={<BookOpen className="size-4" />}>
                  How to use this app
                </ButtonLink>
                <Link to="/login" className="px-2 text-[15px] font-semibold text-primary hover:underline sm:ml-1">
                  Sign in
                </Link>
              </motion.div>
              <motion.ul variants={fadeUp} className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-fg-muted">
                <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-positive" aria-hidden /> Sample data — safe to try</li>
                <li className="flex items-center gap-2"><Lock className="size-4 text-positive" aria-hidden /> No bank or password needed</li>
                <li className="flex items-center gap-2"><PiggyBank className="size-4 text-positive" aria-hidden /> Planning help, not a bank</li>
              </motion.ul>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}>
              <HeroSimulator />
              <p className="mt-3 text-center text-[13px] text-fg-subtle">Move the slider — this is how the What-if check works.</p>
            </motion.div>
          </div>
        </section>

        {/* Who it is for */}
        <section aria-labelledby="who-h" className="border-y border-line bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <motion.h2 id="who-h" variants={fadeUp} {...inView} className="text-2xl font-bold text-fg sm:text-3xl">
              Who can use ArthoGyan?
            </motion.h2>
            <motion.ul variants={{ show: { transition: { staggerChildren: 0.08 } } }} {...inView} className="mt-8 grid gap-4 md:grid-cols-3">
              {AUDIENCE.map((a) => (
                <motion.li key={a.title} variants={fadeUp} className="flex gap-4 rounded-card border border-line bg-bg-elevated p-5">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary" aria-hidden>
                    <a.icon className="size-6" />
                  </span>
                  <div>
                    <h3 className="text-[17px] font-semibold text-fg">{a.title}</h3>
                    <p className="mt-1 text-[15px] leading-6 text-fg-muted">{a.text}</p>
                  </div>
                </motion.li>
              ))}
            </motion.ul>
          </div>
        </section>

        {/* B. Features */}
        <section id="features" className="scroll-mt-20">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <motion.div variants={fadeUp} {...inView} className="max-w-2xl">
              <p className="text-sm font-semibold text-primary">What you can do</p>
              <h2 className="text-balance mt-2 text-3xl font-bold text-fg sm:text-4xl">Everything your family needs, in simple steps</h2>
              <p className="mt-3 text-[17px] leading-7 text-fg-muted">Start with the everyday tasks. The planning tools are there when you need them.</p>
            </motion.div>
            <div className="mt-10 space-y-10">
              {FEATURE_GROUPS.map((g) => (
                <div key={g.title}>
                  <div className="mb-4 flex flex-wrap items-baseline gap-x-3">
                    <h3 className="text-xl font-bold text-fg">{g.title}</h3>
                    <p className="text-[15px] text-fg-muted">{g.subtitle}</p>
                  </div>
                  <motion.ul variants={{ show: { transition: { staggerChildren: 0.06 } } }} {...inView} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {g.items.map((f) => (
                      <motion.li key={f.name} variants={fadeUp} className="group flex flex-col rounded-card border border-line bg-surface p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
                        <span className="grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary transition-colors group-hover:bg-primary group-hover:text-primary-fg" aria-hidden>
                          <f.icon className="size-6" />
                        </span>
                        <h4 className="mt-4 text-lg font-semibold text-fg">{f.name}</h4>
                        <p className="mt-1 text-[15px] leading-6 text-fg-muted">{f.text}</p>
                        <p className="mt-3 rounded-xl bg-surface-2/70 px-3 py-2 text-sm leading-6 text-fg">
                          <span className="font-semibold">You can: </span>
                          {f.canDo}
                        </p>
                        <ButtonLink to={f.to} variant="soft" className="mt-4 w-full sm:w-fit" rightIcon={<ArrowRight className="size-4" />}>
                          {f.action}
                        </ButtonLink>
                      </motion.li>
                    ))}
                  </motion.ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* C. How it works */}
        <section id="how-it-works" className="scroll-mt-20 border-y border-line bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <motion.div variants={fadeUp} {...inView} className="max-w-2xl">
              <p className="text-sm font-semibold text-primary">How it works</p>
              <h2 className="mt-2 text-3xl font-bold text-fg sm:text-4xl">Four simple steps</h2>
            </motion.div>
            <motion.ol variants={{ show: { transition: { staggerChildren: 0.1 } } }} {...inView} className="relative mt-10 grid gap-6 md:grid-cols-4">
              <span className="absolute left-6 right-6 top-6 hidden h-0.5 bg-line md:block" aria-hidden />
              {STEPS.map((s, i) => (
                <motion.li key={s.title} variants={fadeUp} className="relative flex gap-4 md:block">
                  <span className="relative z-10 grid size-12 shrink-0 place-items-center rounded-full bg-primary font-display text-lg font-bold text-primary-fg shadow-md ring-4 ring-surface">
                    {i + 1}
                  </span>
                  <div className="md:mt-5">
                    <h3 className="flex items-center gap-2 text-lg font-semibold text-fg">
                      <s.icon className="size-5 text-primary" aria-hidden /> {s.title}
                    </h3>
                    <p className="mt-1.5 text-[15px] leading-6 text-fg-muted">{s.text}</p>
                  </div>
                </motion.li>
              ))}
            </motion.ol>
            <div className="mt-10">
              <ButtonLink to="/dashboard" size="lg" rightIcon={<ArrowRight className="size-4" />}>
                Start with step 1
              </ButtonLink>
            </div>
          </div>
        </section>

        {/* D. Help and user guide */}
        <section id="help" className="scroll-mt-20">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <motion.div
              variants={fadeUp}
              {...inView}
              className="grid gap-8 overflow-hidden rounded-[28px] bg-[linear-gradient(140deg,#16337f_0%,#0d2152_65%,#0b1a40_100%)] p-6 text-white shadow-md sm:p-10 lg:grid-cols-[1fr_1.1fr] dark:bg-[linear-gradient(140deg,#15275a_0%,#0e1a3a_70%,#0b142c_100%)]"
            >
              <div>
                <span className="grid size-12 place-items-center rounded-2xl bg-white/10 text-[#5eead4]" aria-hidden>
                  <LifeBuoy className="size-6" />
                </span>
                <h2 className="mt-5 text-3xl font-bold">Not sure where to start?</h2>
                <p className="mt-3 text-[17px] leading-7 text-white/75">
                  The User Guide explains every page step by step, in simple words, with a picture of the screen. Every page in the app also has a “How does this work?” button.
                </p>
                <ButtonLink to="/help" size="lg" className="mt-6 bg-white text-[#0d2152] hover:bg-white/90" leftIcon={<BookOpen className="size-4" />}>
                  How to use this app
                </ButtonLink>
              </div>
              <div>
                <p className="text-sm font-semibold text-white/70">Popular guide topics</p>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {HELP_TOPICS.filter((t) => ['start', 'dashboard', 'money', 'bills', 'whatif', 'goals'].includes(t.id)).map((t) => (
                    <li key={t.id}>
                      <Link to={`/help#${t.id}`} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5 text-[15px] font-medium transition-colors hover:bg-white/[0.12]">
                        <t.icon className="size-5 shrink-0 text-[#5eead4]" aria-hidden />
                        <span className="flex-1">{t.title}</span>
                        <ArrowRight className="size-4 text-white/50" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          </div>
        </section>

        {/* E. FAQ */}
        <section id="faq" className="scroll-mt-20 border-t border-line bg-surface">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <p className="text-sm font-semibold text-primary">Questions</p>
              <h2 className="mt-2 text-3xl font-bold text-fg sm:text-4xl">Common questions</h2>
              <p className="mt-3 text-[17px] leading-7 text-fg-muted">Short answers to what families ask most.</p>
              <ButtonLink to="/help#faq" variant="secondary" className="mt-5" leftIcon={<CircleHelp className="size-4" />}>
                More questions in the guide
              </ButtonLink>
            </div>
            <Accordion items={FAQ.slice(0, 6).map((f, i) => ({ id: `home-faq-${i}`, title: f.q, content: f.a }))} />
          </div>
        </section>

        {/* Trust */}
        <section aria-labelledby="trust-h" className="border-t border-line">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 id="trust-h" className="text-2xl font-bold text-fg sm:text-3xl">
              Safe and honest by design
            </h2>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: ShieldCheck, title: 'No real money', text: 'ArthoGyan never holds, sends or receives money.' },
                { icon: Lock, title: 'Your data stays here', text: 'Everything is saved only in this browser.' },
                { icon: Eye, title: 'Clear labels', text: 'Money received and money only expected are never mixed.' },
                { icon: HandHeart, title: 'You decide', text: 'Suggestions are ideas only. Nothing changes without you.' },
              ].map((p) => (
                <li key={p.title} className="rounded-card border border-line bg-surface p-5">
                  <p.icon className="size-6 text-positive" aria-hidden />
                  <h3 className="mt-3 text-[17px] font-semibold text-fg">{p.title}</h3>
                  <p className="mt-1 text-[15px] leading-6 text-fg-muted">{p.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* F. Support */}
        <section id="support" aria-labelledby="support-h" className="scroll-mt-20 border-t border-line bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 id="support-h" className="text-2xl font-bold text-fg sm:text-3xl">
              Need help?
            </h2>
            <ul className="mt-8 grid gap-4 md:grid-cols-3">
              <li className="rounded-card border border-line bg-bg-elevated p-5">
                <BookOpen className="size-6 text-primary" aria-hidden />
                <h3 className="mt-3 text-[17px] font-semibold text-fg">Read the User Guide</h3>
                <p className="mt-1 text-[15px] leading-6 text-fg-muted">Step-by-step instructions and answers to common problems.</p>
                <Link to="/help" className="mt-3 inline-flex items-center gap-1.5 text-[15px] font-semibold text-primary hover:underline">
                  Open the guide <ArrowRight className="size-4" aria-hidden />
                </Link>
              </li>
              <li className="rounded-card border border-line bg-bg-elevated p-5">
                <CircleHelp className="size-6 text-primary" aria-hidden />
                <h3 className="mt-3 text-[17px] font-semibold text-fg">Help on every page</h3>
                <p className="mt-1 text-[15px] leading-6 text-fg-muted">Press “How does this work?” or the “Help” button at the top of any screen.</p>
              </li>
              <li className="rounded-card border border-line bg-bg-elevated p-5">
                <Sparkles className="size-6 text-primary" aria-hidden />
                <h3 className="mt-3 text-[17px] font-semibold text-fg">Ask the assistant</h3>
                <p className="mt-1 text-[15px] leading-6 text-fg-muted">Ask questions about your family’s money in simple words (demo answers).</p>
                <Link to="/assistant" className="mt-3 inline-flex items-center gap-1.5 text-[15px] font-semibold text-primary hover:underline">
                  Ask a question <ArrowRight className="size-4" aria-hidden />
                </Link>
              </li>
            </ul>
            <p className="mt-6 text-sm text-fg-subtle">Contact details for a support team will be published when ArthoGyan launches. This version is a demonstration.</p>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
          <Logo className="opacity-90" />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-fg-muted">
            <Link to="/dashboard" className="hover:text-fg">Get started</Link>
            <Link to="/help" className="hover:text-fg">User guide</Link>
            <Link to="/login" className="hover:text-fg">Sign in</Link>
            <a href="#faq" className="hover:text-fg">FAQ</a>
          </nav>
        </div>
        <p className="mx-auto max-w-6xl px-4 pb-8 text-xs leading-5 text-fg-subtle sm:px-6">
          ArthoGyan is a planning tool — not a bank, remittance service, lender or financial adviser. This demonstration uses a made-up family and sample figures.
        </p>
      </footer>
    </div>
  );
}
