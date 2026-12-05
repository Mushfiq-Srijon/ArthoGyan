import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, House, LifeBuoy, Lock, MapPin, Send, ShieldCheck, Users } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Form';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useResetDemo } from '@/hooks/useResetDemo';

export function DemoEntryPage() {
  useDocumentTitle('Sign in');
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
          Back to Home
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
        <div className="flex h-16 items-center justify-between gap-2 px-5 sm:px-8">
          <span className="lg:invisible">
            <Logo />
          </span>
          <div className="flex items-center gap-1.5">
            <ButtonLink to="/" variant="secondary" size="sm" leftIcon={<House className="size-4" />} className="lg:hidden">
              Home
            </ButtonLink>
            <ButtonLink to="/help#account" variant="ghost" size="sm" leftIcon={<LifeBuoy className="size-4" />}>
              Help
            </ButtonLink>
            <ThemeToggle />
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 pb-12 sm:px-8">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="w-full max-w-md">
            <h1 className="text-[28px] font-bold text-fg">Welcome to ArthoGyan</h1>
            <p className="mt-2 text-[15px] leading-7 text-fg-muted">
              In this version you do not need an account. Open the sample family below to try everything safely — no email or password.
            </p>

            <div className="mt-8 rounded-card border border-line bg-surface p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-xl bg-navy font-display text-sm font-bold text-white dark:bg-primary-soft dark:text-primary">RH</span>
                <div className="min-w-0">
                  <p className="font-semibold text-fg">Rahman household</p>
                  <p className="flex items-center gap-1 text-xs text-fg-subtle">
                    <MapPin className="size-3" aria-hidden /> Mirpur, Dhaka · you will see it as Salma, who manages the money
                  </p>
                </div>
              </div>
              <div className="mt-4 rounded-xl bg-surface-2 p-3">
                <Checkbox checked={fresh} onChange={setFresh} label="Start from fresh sample data" description="Removes changes you made earlier in this browser." />
              </div>
              <Button size="lg" className="mt-4 w-full" onClick={explore} loading={reset.isPending} rightIcon={<ArrowRight className="size-4" />}>
                Open the demo family
              </Button>
            </div>

            <div className="mt-8 rounded-card border border-dashed border-line-strong p-5">
              <p className="flex items-center gap-2 text-[15px] font-semibold text-fg">
                <Lock className="size-4 text-fg-subtle" aria-hidden /> Creating an account and signing in
              </p>
              <p className="mt-1.5 text-[14px] leading-6 text-fg-muted">
                Personal accounts are coming in a later version. Until then, nobody is asked for a password and nothing you type leaves this browser.
              </p>
              <ButtonLink to="/help#account" variant="ghost" size="sm" className="mt-2 -ml-2.5">
                Read how accounts will work
              </ButtonLink>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
