import { useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { Bell, Database, Download, Home, Info, Moon, Palette, RotateCcw, ShieldCheck, Sparkles, Sun, Users } from 'lucide-react';
import type { AppSettings, AssistantContextScope, HouseholdRole } from '@/types/domain';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, TrustLabel } from '@/components/ui/Badge';
import { Checkbox, Field, Input, Switch } from '@/components/ui/Form';
import { Segmented } from '@/components/ui/Segmented';
import { Skeleton } from '@/components/ui/Display';
import { ConfirmDialog } from '@/components/feedback/States';
import { useTheme } from '@/app/providers/ThemeProvider';
import { useFormat, useHouseholdContext, useSettings, useUpdateHousehold, useUpdateSettings } from '@/hooks/useHousehold';
import { useResetDemo } from '@/hooks/useResetDemo';
import { DEFAULT_SETTINGS } from '@/data/seed';
import { services, DATA_SOURCE } from '@/services';
import { formatDate, formatMoney } from '@/lib/format';
import { downloadFile } from '@/lib/download';
import { SCOPE_META, SCOPE_ORDER } from '@/features/assistant/facts';
import { cn } from '@/lib/cn';
import { useTextSize } from '@/app/providers/textSize';
import { useGettingStarted } from '@/features/dashboard/gettingStarted';

const SECTIONS = [
  { id: 'profile', label: 'Family profile', icon: Home },
  { id: 'preferences', label: 'Display & text size', icon: Palette },
  { id: 'notifications', label: 'Alerts', icon: Bell },
  { id: 'assistant', label: 'Assistant', icon: Sparkles },
  { id: 'data', label: 'Privacy & data', icon: ShieldCheck },
  { id: 'about', label: 'About this version', icon: Info },
] as const;

const ROLE: Record<HouseholdRole, { label: string; tone: 'primary' | 'info' | 'neutral' }> = {
  planner: { label: 'Household planner', tone: 'primary' },
  sender: { label: 'Family member abroad', tone: 'info' },
  member: { label: 'Household member', tone: 'neutral' },
};

function Section({ id, icon, title, description, children }: { id: string; icon: ReactNode; title: string; description: ReactNode; children: ReactNode }) {
  return (
    <motion.section id={id} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} className="scroll-mt-24">
      <Card>
        <CardHeader icon={icon} title={title} description={description} />
        <CardBody className="space-y-5">{children}</CardBody>
      </Card>
    </motion.section>
  );
}

export function SettingsPage() {
  const { hash } = useLocation();
  const settings = useSettings().data ?? DEFAULT_SETTINGS;
  const update = useUpdateSettings();
  const set = (patch: Partial<AppSettings>) => update.mutate(patch);

  useEffect(() => {
    if (!hash) return;
    // Wait for the page entrance (and the shell's scroll-to-top) to finish before jumping to the section.
    const t = window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 450);
    return () => window.clearTimeout(t);
  }, [hash]);

  return (
    <>
      <PageHeader
        title="Settings"
        description="Make the app comfortable for you: bigger text, light or dark colours, alerts and your data. Changes save automatically."
        help="settings"
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="no-print hidden lg:block">
          <ul className="sticky top-24 space-y-0.5">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-medium text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg">
                  <s.icon className="size-4" aria-hidden />
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 space-y-5">
          <ProfileSection />
          <PreferencesSection settings={settings} set={set} />

          <Section id="notifications" icon={<Bell />} title="Alerts" description="Shown inside the app only — no SMS or email is sent.">
            <Switch label="Late bills" description="When a bill is not paid by its due date." checked={settings.notifications.overdueBills} onCheckedChange={(v) => set({ notifications: { ...settings.notifications, overdueBills: v } })} />
            <Switch label="Bills due soon" description="Bills due in the next three days." checked={settings.notifications.upcomingBills} onCheckedChange={(v) => set({ notifications: { ...settings.notifications, upcomingBills: v } })} />
            <Switch
              label="Money from abroad"
              description="When money is late, arriving soon, or has just arrived."
              checked={settings.notifications.remittanceUpdates}
              onCheckedChange={(v) => set({ notifications: { ...settings.notifications, remittanceUpdates: v } })}
            />
            <Switch label="Savings goal reminders" description="When your monthly saving is not enough to reach a goal on time." checked={settings.notifications.goalReminders} onCheckedChange={(v) => set({ notifications: { ...settings.notifications, goalReminders: v } })} />
            {(settings.dismissedNotificationIds.length > 0 || settings.readNotificationIds.length > 0) && (
              <Button variant="ghost" size="sm" onClick={() => set({ dismissedNotificationIds: [], readNotificationIds: [] })}>
                Restore dismissed notifications
              </Button>
            )}
          </Section>

          <Section id="assistant" icon={<Sparkles />} title="Assistant" description="Your agreement and what the assistant may use. In this version the assistant gives demo answers only.">
            <Switch
              label="I agree to share selected figures with the assistant"
              description="Required before asking a question. Turning this off stops the assistant from answering until you agree again."
              checked={settings.assistantConsent}
              onCheckedChange={(v) => set({ assistantConsent: v })}
            />
            <fieldset className="space-y-3 rounded-2xl border border-line p-4">
              <legend className="px-1 text-[13px] font-medium text-fg">Shared by default</legend>
              {SCOPE_ORDER.map((s: AssistantContextScope) => (
                <Checkbox
                  key={s}
                  checked={settings.assistantDefaultContext.includes(s)}
                  onChange={(v) => set({ assistantDefaultContext: v ? [...settings.assistantDefaultContext, s] : settings.assistantDefaultContext.filter((x) => x !== s) })}
                  label={SCOPE_META[s].label}
                  description={SCOPE_META[s].description}
                />
              ))}
            </fieldset>
            <div className="rounded-2xl border border-dashed border-line-strong p-4">
              <Switch
                label="Simulate an unavailable provider"
                description="Demo tool: the assistant returns an error so the retry and error states can be shown. No data is changed."
                checked={settings.simulateAssistantOutage}
                onCheckedChange={(v) => set({ simulateAssistantOutage: v })}
              />
            </div>
          </Section>

          <DataSection />

          <Section id="about" icon={<Info />} title="About this version" description="What is real and what is only a demonstration.">
            <dl className="grid gap-3 text-[13px] sm:grid-cols-2">
              {[
                ['Status', 'Frontend complete; backend and live AI integration pending.'],
                ['Data source', `${DATA_SOURCE === 'mock' ? 'Local mock services' : 'API'} · stored in this browser`],
                ['Exchange rates', 'Illustrative sample or user-entered — no live FX feed'],
                ['Authentication', 'Demo entry only — no real accounts or sign-in'],
                ['AI assistant', 'Curated mock responses; calculations always by ArthoGyan'],
                ['Money movement', 'None — ArthoGyan is a planning tool, not a bank or remittance provider'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-surface-2/60 p-3">
                  <dt className="text-xs text-fg-subtle">{k}</dt>
                  <dd className="mt-0.5 font-medium text-fg">{v}</dd>
                </div>
              ))}
            </dl>
          </Section>
        </div>
      </div>
    </>
  );
}

function ProfileSection() {
  const ctx = useHouseholdContext();
  const save = useUpdateHousehold();
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const household = ctx.data?.household;

  useEffect(() => {
    if (household) {
      setName(household.name);
      setCity(household.city);
    }
  }, [household]);

  const dirty = Boolean(household && (name.trim() !== household.name || city.trim() !== household.city));
  // Only judge what the user has typed: no red messages while the saved values are still loading.
  const nameErr = !dirty ? undefined : name.trim().length < 2 ? 'Enter a family name' : name.length > 50 ? 'Keep it under 50 characters' : undefined;
  const cityErr = !dirty ? undefined : city.trim().length < 2 ? 'Enter a city or area' : city.length > 60 ? 'Keep it under 60 characters' : undefined;

  return (
    <Section id="profile" icon={<Home />} title="Family profile" description="Your family’s name and area. All names here are made-up sample values.">
      {!household ? (
        <Skeleton className="h-32 w-full" />
      ) : (
        <>
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!nameErr && !cityErr && dirty) save.mutate({ name: name.trim(), city: city.trim() });
            }}
          >
            <Field label="Family name" error={nameErr}>
              {(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} />}
            </Field>
            <Field label="City / area" error={cityErr}>
              {(p) => <Input {...p} value={city} onChange={(e) => setCity(e.target.value)} />}
            </Field>
            <Field label="Base currency" hint="Whether a household can plan in more than one currency is a product decision still to be made.">
              {(p) => <Input {...p} value={`${household.baseCurrency} — Bangladeshi taka`} readOnly disabled />}
            </Field>
            <div className="flex items-end justify-end gap-2 sm:col-span-1">
              <Button
                variant="secondary"
                disabled={!dirty || save.isPending}
                onClick={() => {
                  setName(household.name);
                  setCity(household.city);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={!dirty || Boolean(nameErr || cityErr)} loading={save.isPending}>
                Save profile
              </Button>
            </div>
          </form>
          <div>
            <p className="mb-2 flex items-center gap-2 text-[13px] font-medium text-fg">
              <Users className="size-4 text-fg-subtle" aria-hidden /> Household members
            </p>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {household.members.map((m) => (
                <li key={m.id} className="flex min-w-0 items-center gap-3 rounded-[14px] border border-line p-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-3 text-xs font-semibold text-fg-muted" aria-hidden>
                    {m.name
                      .split(' ')
                      .map((w) => w[0])
                      .join('')
                      .slice(0, 2)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-fg">{m.name}</span>
                    <span className="block truncate text-xs text-fg-subtle">
                      {m.relation} · {m.location}
                    </span>
                    <Badge tone={ROLE[m.role].tone} className="mt-1.5 h-5">
                      {ROLE[m.role].label}
                    </Badge>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-fg-subtle">Inviting members and per-member permissions arrive with real accounts in a later stage.</p>
          </div>
        </>
      )}
    </Section>
  );
}

function Row({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-medium text-fg">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-fg-subtle">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function PreferencesSection({ settings, set }: { settings: AppSettings; set: (p: Partial<AppSettings>) => void }) {
  const { theme, setTheme } = useTheme();
  const { today } = useFormat();
  const sample = { amountMinor: 12_345_650, currency: 'BDT' as const };
  const prefs = { numberLocale: settings.numberLocale, currencyDisplay: settings.currencyDisplay, dateFormat: settings.dateFormat };
  const [textSize, setTextSize] = useTextSize();
  const started = useGettingStarted();
  return (
    <Section id="preferences" icon={<Palette />} title="Display & text size" description="Text size, colours, and how amounts and dates are shown.">
      <Row label="Text size" hint="Choose “Large” if the text is hard to read. Everything gets a little bigger.">
        <Segmented
          label="Text size"
          size="md"
          value={textSize}
          onChange={setTextSize}
          options={[
            { value: 'normal', label: 'Normal' },
            { value: 'large', label: <span className="text-[15px]">Large</span> },
          ]}
        />
      </Row>
      <Row label="Theme" hint="Light is the default. Your choice is remembered on this device.">
        <Segmented
          label="Theme"
          size="md"
          value={theme}
          onChange={(t) => setTheme(t)}
          options={[
            { value: 'light', label: (
              <>
                <Sun className="size-3.5" aria-hidden /> Light
              </>
            ) },
            { value: 'dark', label: (
              <>
                <Moon className="size-3.5" aria-hidden /> Dark
              </>
            ) },
          ]}
        />
      </Row>
      <Row label="Number grouping" hint={<>Preview: <span className="tabular font-medium text-fg">{formatMoney(sample, prefs)}</span></>}>
        <Segmented
          label="Number grouping"
          size="md"
          value={settings.numberLocale}
          onChange={(v) => set({ numberLocale: v })}
          options={[
            { value: 'en-IN', label: 'Lakh · 1,23,456' },
            { value: 'en-US', label: 'International · 123,456' },
          ]}
        />
      </Row>
      <Row label="Currency display">
        <Segmented
          label="Currency display"
          size="md"
          value={settings.currencyDisplay}
          onChange={(v) => set({ currencyDisplay: v })}
          options={[
            { value: 'symbol', label: 'Symbol · ৳' },
            { value: 'code', label: 'Code · BDT' },
          ]}
        />
      </Row>
      <Row label="Date format" hint={<>Preview: <span className="font-medium text-fg">{formatDate(today, prefs)}</span></>}>
        <Segmented
          label="Date format"
          size="md"
          value={settings.dateFormat}
          onChange={(v) => set({ dateFormat: v })}
          options={[
            { value: 'dmy', label: 'Day first' },
            { value: 'mdy', label: 'Month first' },
          ]}
        />
      </Row>
      <Row label="Getting-started steps" hint="The short checklist shown at the top of the Dashboard.">
        <Button variant="secondary" size="sm" onClick={started.restart} disabled={!started.hidden && started.done.length === 0}>
          {started.hidden ? 'Show them again' : 'Start them again'}
        </Button>
      </Row>
    </Section>
  );
}

function DataSection() {
  const reset = useResetDemo();
  const [confirm, setConfirm] = useState(false);
  const [exporting, setExporting] = useState(false);

  async function exportJson() {
    setExporting(true);
    try {
      const data = await services.settings.exportData();
      downloadFile(`arthogyan-demo-data-${data.seededOn}.json`, JSON.stringify(data, null, 2), 'application/json');
      toast.success('Data exported', { description: 'A JSON copy of the demo household was saved by your browser.' });
    } catch {
      toast.error('Export failed');
    } finally {
      setExporting(false);
    }
  }

  return (
    <Section id="data" icon={<ShieldCheck />} title="Privacy & data" description={<TrustLabel>Synthetic demo data only</TrustLabel>}>
      <ul className="space-y-2 text-[13px] leading-5 text-fg-muted">
        {[
          'Everything you add is stored only in this browser (localStorage). Nothing is sent to a server in Round 1.',
          'No bank, mobile-wallet or remittance-provider accounts are connected, and no money is moved.',
          'When the assistant is connected later, only the figures you select are shared — never passwords, IDs or full transaction histories.',
          'Do not enter real household financial data into this public demo.',
        ].map((t) => (
          <li key={t} className="flex gap-2.5">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-positive" aria-hidden />
            {t}
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2 border-t border-line pt-5 sm:flex-row">
        <Button variant="secondary" leftIcon={<Download className="size-4" />} loading={exporting} onClick={exportJson}>
          Export data (JSON)
        </Button>
        <Button variant="danger-soft" leftIcon={<RotateCcw className="size-4" />} onClick={() => setConfirm(true)}>
          Reset demo data
        </Button>
      </div>
      <p className={cn('flex items-center gap-2 text-xs text-fg-subtle')}>
        <Database className="size-3.5" aria-hidden /> Reset restores the original sample household; theme and browser preferences are kept.
      </p>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Start again with the sample family?"
        tone="primary"
        confirmLabel="Yes, reset"
        loading={reset.isPending}
        description="Every transfer, expense, budget, goal, scenario and assistant conversation you added or changed will be replaced with the original sample household. This only affects data stored in this browser."
        onConfirm={() => reset.mutate(undefined, { onSettled: () => setConfirm(false) })}
      />
    </Section>
  );
}
