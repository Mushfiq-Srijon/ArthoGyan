import { motion } from 'motion/react';
import {
  ArrowRight,
  Calculator,
  CalendarClock,
  ChartColumn,
  Eye,
  FileText,
  Layers,
  LayoutDashboard,
  MessageSquareText,
  PiggyBank,
  Receipt,
  Scale,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { ButtonLink } from '@/components/ui/Button';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { HeroSimulator } from './HeroSimulator';

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const } },
};

const MODULES: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: LayoutDashboard, title: 'Household overview', text: 'Available cash, received vs expected income, and what is due next — on one screen.' },
  { icon: Send, title: 'Remittances', text: 'Record transfers with sent and received amounts, fees, rates and a clear status.' },
  { icon: Receipt, title: 'Expenses & obligations', text: 'Track recurring bills, due dates and what is already paid versus still planned.' },
  { icon: Wallet, title: 'Budget planner', text: 'Split planned income into essentials, flexible spending and savings — with instant totals.' },
  { icon: SlidersHorizontal, title: 'Irregular-income simulator', text: 'Delay or shrink a transfer and see exactly which bills come first.' },
  { icon: PiggyBank, title: 'Savings goals', text: 'Targets, monthly contributions and an honest view of whether a goal is realistic.' },
  { icon: MessageSquareText, title: 'Planning assistant', text: 'Plain-language explanations of your figures. It explains; it never decides.' },
  { icon: FileText, title: 'Reports', text: 'Monthly trends, category breakdowns and remittance history you can export.' },
];

const PRINCIPLES: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Calculator, title: 'Deterministic numbers', text: 'Every balance, shortfall and projection is calculated by ArthoGyan’s own rules — the same inputs always give the same answer.' },
  { icon: Eye, title: 'Uncertainty made visible', text: 'Received, expected and hypothetical money are labelled and never mixed. An expected transfer is not cash until it arrives.' },
  { icon: Scale, title: 'You stay in control', text: 'AI suggestions are optional explanations. Nothing is paid, moved or changed without your action.' },
  { icon: ShieldCheck, title: 'Privacy by design', text: 'Minimum data, explicit consent before sharing context, and no bank credentials — ever.' },
];

export function LandingPage() {
  useDocumentTitle('');
  return (
    <div className="min-h-dvh overflow-x-clip bg-bg">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-bg/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <nav aria-label="Sections" className="hidden items-center gap-7 text-sm font-medium text-fg-muted md:flex">
            <a href="#problem" className="transition-colors hover:text-fg">Why it matters</a>
            <a href="#modules" className="transition-colors hover:text-fg">What’s inside</a>
            <a href="#trust" className="transition-colors hover:text-fg">Trust</a>
          </nav>
          <div className="flex items-center gap-1.5">
            <ThemeToggle />
            <ButtonLink to="/login" variant="ghost" size="sm" className="hidden sm:inline-flex">
              Sign in
            </ButtonLink>
            <ButtonLink to="/dashboard" size="sm" rightIcon={<ArrowRight className="size-3.5" />}>
              Explore demo
            </ButtonLink>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative">
          <div className="bg-dots pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)] opacity-60" aria-hidden />
          <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[56rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" aria-hidden />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-20">
            <motion.div variants={{ show: { transition: { staggerChildren: 0.08 } } }} initial="hidden" animate="show">
              <motion.p variants={fadeUp} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-fg-muted shadow-xs">
                <span className="size-1.5 rounded-full bg-positive-strong" aria-hidden />
                Household planning for remittance-dependent families
              </motion.p>
              <motion.h1 variants={fadeUp} className="text-balance mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-fg sm:text-5xl lg:text-[56px]">
                When the transfer is late, <span className="text-primary">your plan shouldn’t be.</span>
              </motion.h1>
              <motion.p variants={fadeUp} className="mt-5 max-w-xl text-base leading-7 text-fg-muted sm:text-lg">
                ArthoGyan helps households understand incoming money, plan outgoing money, and test realistic scenarios — before making a decision.
              </motion.p>
              <motion.div variants={fadeUp} className="mt-8 flex flex-wrap items-center gap-3">
                <ButtonLink to="/dashboard" size="lg" rightIcon={<ArrowRight className="size-4" />}>
                  Explore the demo household
                </ButtonLink>
                <ButtonLink to="/login" size="lg" variant="secondary">
                  Demo entry
                </ButtonLink>
              </motion.div>
              <motion.ul variants={fadeUp} className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-fg-subtle">
                <li className="flex items-center gap-1.5"><ShieldCheck className="size-4 text-positive" aria-hidden /> Fictional sample data</li>
                <li className="flex items-center gap-1.5"><Layers className="size-4 text-positive" aria-hidden /> No bank connection</li>
                <li className="flex items-center gap-1.5"><Scale className="size-4 text-positive" aria-hidden /> Planning support, not financial advice</li>
              </motion.ul>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 24, rotate: 0.5 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}>
              <HeroSimulator />
            </motion.div>
          </div>
        </section>

        {/* Problem */}
        <section id="problem" className="scroll-mt-20 border-y border-line bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }} className="max-w-2xl">
              <p className="text-sm font-semibold text-primary">The problem</p>
              <h2 className="text-balance mt-2 text-3xl font-bold text-fg sm:text-4xl">Income arrives on its own schedule. Bills don’t.</h2>
              <p className="mt-4 text-base leading-7 text-fg-muted">
                “If the transfer is late or smaller than expected, which expenses can we still cover — and what happens to our savings goal?” ArthoGyan is built to answer that question clearly.
              </p>
            </motion.div>
            <motion.div variants={{ show: { transition: { staggerChildren: 0.1 } } }} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }} className="mt-12 grid gap-4 md:grid-cols-3">
              {[
                { icon: ChartColumn, title: 'Amounts vary', text: 'Exchange rates, fees and overtime change what actually arrives each month.' },
                { icon: CalendarClock, title: 'Arrival dates slip', text: 'Exchange-house holds and holidays push money days past the usual date.' },
                { icon: Receipt, title: 'Obligations stay fixed', text: 'Rent, school fees, utilities and loan instalments are due regardless.' },
              ].map((c) => (
                <motion.div key={c.title} variants={fadeUp} className="rounded-card border border-line bg-bg-elevated p-6 transition-shadow hover:shadow-md">
                  <span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary">
                    <c.icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-fg">{c.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-fg-muted">{c.text}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Modules */}
        <section id="modules" className="scroll-mt-20">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }} className="max-w-2xl">
              <p className="text-sm font-semibold text-primary">What’s inside</p>
              <h2 className="text-balance mt-2 text-3xl font-bold text-fg sm:text-4xl">One calm place for the household’s money decisions</h2>
            </motion.div>
            <motion.ul variants={{ show: { transition: { staggerChildren: 0.06 } } }} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {MODULES.map((m) => (
                <motion.li key={m.title} variants={fadeUp} className="group rounded-card border border-line bg-surface p-5 transition-all hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md">
                  <m.icon className="size-5 text-primary transition-transform group-hover:scale-110" aria-hidden />
                  <h3 className="mt-4 text-[15px] font-semibold text-fg">{m.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-5 text-fg-muted">{m.text}</p>
                </motion.li>
              ))}
            </motion.ul>
          </div>
        </section>

        {/* Trust */}
        <section id="trust" className="scroll-mt-20 bg-navy text-white">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }} className="max-w-2xl">
              <p className="text-sm font-semibold text-[#5eead4]">Built on trust</p>
              <h2 className="text-balance mt-2 text-3xl font-bold sm:text-4xl">Numbers you can explain. Help you can verify.</h2>
            </motion.div>
            <motion.ul variants={{ show: { transition: { staggerChildren: 0.08 } } }} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} className="mt-12 grid gap-6 sm:grid-cols-2">
              {PRINCIPLES.map((p) => (
                <motion.li key={p.title} variants={fadeUp} className="flex gap-4 rounded-card border border-white/10 bg-white/[0.04] p-6">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-[#5eead4]">
                    <p.icon className="size-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold">{p.title}</h3>
                    <p className="mt-1.5 text-sm leading-6 text-white/70">{p.text}</p>
                  </div>
                </motion.li>
              ))}
            </motion.ul>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="flex flex-col items-start justify-between gap-6 rounded-[28px] border border-line bg-surface p-8 shadow-sm sm:p-10 md:flex-row md:items-center"
          >
            <div>
              <h2 className="text-2xl font-bold text-fg sm:text-3xl">Walk through a real household plan</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-fg-muted">
                Meet the fictional Rahman household in Dhaka: twelve months of transfers from Dubai and Kuala Lumpur, recurring bills, savings goals — and a delayed transfer to plan around.
              </p>
            </div>
            <ButtonLink to="/dashboard" size="lg" rightIcon={<ArrowRight className="size-4" />}>
              Explore demo
            </ButtonLink>
          </motion.div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-xs leading-5 text-fg-subtle sm:px-6 md:flex-row md:items-center md:justify-between">
          <Logo className="opacity-80" />
          <p className="max-w-2xl md:text-right">
            ArthoGyan is a planning and decision-support product — not a bank, remittance provider, lender, payment processor or investment adviser. Hackathon Round 1 frontend using fictional data.
          </p>
        </div>
      </footer>
    </div>
  );
}
