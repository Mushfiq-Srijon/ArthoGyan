import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Lock, MapPin, Send, ShieldCheck, Users } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Checkbox, Field, Input } from '@/components/ui/Form';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useResetDemo } from '@/hooks/useResetDemo';

export function DemoEntryPage() {
  useDocumentTitle('Demo entry');
  const navigate = useNavigate();
  const reset = useResetDemo();
  const [fresh, setFresh] = useState(false);

  async function explore() {
    if (fresh) await reset.mutateAsync();
    navigate('/dashboard');
  }

  return (
    <div className="grid min-h-dvh bg-bg lg:grid-cols-[1fr_1.1fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-[linear-gradient(150deg,#16337f_0%,#0d2152_55%,#091634_100%)] p-10 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -right-24 top-1/3 size-96 rounded-full bg-[#2dd4bf]/10 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:22px_22px]" aria-hidden />
        <ButtonLink to="/" variant="ghost" size="sm" leftIcon={<ArrowLeft className="size-4" />} className="relative w-fit text-white/80 hover:bg-white/10 hover:text-white">
          Back to home
        </ButtonLink>
        <div className="relative mt-auto max-w-md">
          <p className="font-display text-3xl font-bold leading-tight">Understand incoming money. Plan outgoing money. Test scenarios first.</p>
          <p className="mt-4 text-sm leading-6 text-white/70">
            The demo household receives a monthly transfer from Dubai and quarterly support from Kuala Lumpur. This month’s transfer is delayed — a good moment to plan.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-white/80">
            <li className="flex items-center gap-3"><Send className="size-4 text-[#5eead4]" aria-hidden /> 12 months of sample transfers and expenses</li>
            <li className="flex items-center gap-3"><Users className="size-4 text-[#5eead4]" aria-hidden /> Fictional family of six, base currency BDT</li>
            <li className="flex items-center gap-3"><ShieldCheck className="size-4 text-[#5eead4]" aria-hidden /> Stored only in this browser</li>
          </ul>
        </div>
      </aside>

      {/* Entry */}
      <main className="flex flex-col">
        <div className="flex h-16 items-center justify-between px-5 sm:px-8">
          <span className="lg:invisible">
            <Logo />
          </span>
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center px-5 pb-12 sm:px-8">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="w-full max-w-md">
            <h1 className="text-[28px] font-bold text-fg">Welcome to ArthoGyan</h1>
            <p className="mt-2 text-sm leading-6 text-fg-muted">Round 1 is a guided demo. Explore the sample household — no account or real data needed.</p>

            <div className="mt-8 rounded-card border border-line bg-surface p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-xl bg-navy font-display text-sm font-bold text-white dark:bg-primary-soft dark:text-primary">RH</span>
                <div className="min-w-0">
                  <p className="font-semibold text-fg">Rahman household</p>
                  <p className="flex items-center gap-1 text-xs text-fg-subtle">
                    <MapPin className="size-3" aria-hidden /> Mirpur, Dhaka · signed in as Salma (planner)
                  </p>
                </div>
              </div>
              <div className="mt-4 rounded-xl bg-surface-2 p-3">
                <Checkbox checked={fresh} onChange={setFresh} label="Start from fresh sample data" description="Discards changes you made earlier in this browser." />
              </div>
              <Button size="lg" className="mt-4 w-full" onClick={explore} loading={reset.isPending} rightIcon={<ArrowRight className="size-4" />}>
                Explore demo
              </Button>
            </div>

            <div className="my-8 flex items-center gap-3 text-xs text-fg-subtle">
              <span className="h-px flex-1 bg-line" /> Account sign-in <span className="h-px flex-1 bg-line" />
            </div>

            <form aria-describedby="signin-unavailable" onSubmit={(e) => e.preventDefault()} className="space-y-4 opacity-70">
              <fieldset disabled className="space-y-4">
                <Field label="Email">{(p) => <Input {...p} type="email" placeholder="you@example.com" />}</Field>
                <Field label="Password">{(p) => <Input {...p} type="password" placeholder="••••••••" />}</Field>
                <Button type="submit" variant="secondary" className="w-full" leftIcon={<Lock className="size-4" />}>
                  Sign in — unavailable in Round 1
                </Button>
              </fieldset>
            </form>
            <p id="signin-unavailable" className="mt-3 text-xs leading-5 text-fg-subtle">
              Real accounts arrive with the ArthoGyan API in a later round. This demo does not authenticate anyone or store credentials.
            </p>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
