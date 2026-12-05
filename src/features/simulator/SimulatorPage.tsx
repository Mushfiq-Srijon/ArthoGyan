import { motion } from 'motion/react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { FlaskConical, MessageSquareText, Plus, Send, Sparkles } from 'lucide-react';
import type { Scenario } from '@/types/domain';
import { toSnapshot } from '@/lib/finance/scenario';
import { useSaveScenario } from './hooks';
import { PageHeader, stagger } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { TrustLabel } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Display';
import { EmptyState, ErrorState } from '@/components/feedback/States';
import { useQuickActions } from '@/app/QuickActions';
import { useFormat } from '@/hooks/useHousehold';
import { useSimulator } from './useSimulator';
import { ScenarioControls } from './ScenarioControls';
import { ComparisonPanel, VerdictBanner } from './ComparisonPanel';
import { BalanceChart } from './BalanceChart';
import { CashTimeline } from './CashTimeline';
import { SavedScenarios, suggestName } from './SavedScenarios';

export function SimulatorPage() {
  const sim = useSimulator();
  const { base } = useFormat();
  const { openRemittance } = useQuickActions();
  const navigate = useNavigate();
  const save = useSaveScenario();

  /** Demo step 6: save the current scenario, then ask the assistant to explain it in plain language. */
  function explainWithAssistant() {
    if (!sim.transfer || !sim.assumption || !sim.base || !sim.baseline || !sim.scenario) return;
    if (!sim.isModified) {
      navigate(`/assistant?prompt=${encodeURIComponent('Can my household cover the next 30 days of planned expenses?')}`);
      return;
    }
    save.mutate(
      {
        name: suggestName(sim.transfer, sim.assumption, sim.base),
        assumptions: { ...sim.assumption, horizonDays: sim.horizon },
        result: toSnapshot(sim.scenario),
        baseline: toSnapshot(sim.baseline),
      },
      { onSuccess: () => navigate(`/assistant?prompt=${encodeURIComponent('Explain my latest saved scenario.')}`) },
    );
  }

  function onLoad(s: Scenario) {
    const ok = sim.load({ ...s.assumptions }, s.assumptions.horizonDays);
    if (ok) {
      toast.success(`Loaded “${s.name}”`, { description: 'Recalculated with your current records.' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      toast.error('This scenario cannot be loaded', { description: 'Its transfer is no longer pending (received, cancelled or deleted).' });
    }
    return ok;
  }

  return (
    <>
      <PageHeader
        title="What-if check"
        description="What if the next transfer comes late, or is smaller than usual? Pick a situation and see which bills can still be paid on time. Nothing here changes your records."
        help="whatif"
        meta={
          <>
            <TrustLabel>A test only — not a prediction</TrustLabel>
            <TrustLabel>Worked out by ArthoGyan, not AI</TrustLabel>
          </>
        }
      />

      {sim.isError ? (
        <Card>
          <ErrorState message="Household records could not be loaded for the simulator." onRetry={() => window.location.reload()} />
        </Card>
      ) : !sim.ready || !sim.baseline || !sim.scenario ? (
        <SimulatorSkeleton />
      ) : !sim.transfer ? (
        <Card>
          <EmptyState
            icon={<Send />}
            title="No money is expected right now"
            description={`All recorded money from abroad has already arrived (or was cancelled). Add money that is still coming to check what happens if it is late. Money you have today: ${base(sim.startingBalanceMinor)}.`}
            action={
              <Button leftIcon={<Plus className="size-4" />} onClick={() => openRemittance()}>
                Add money that is coming
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[400px_minmax(0,1fr)]">
          {/* On phones and tablets the answer comes first, so it is visible right after picking a situation. */}
          <div className="sticky top-[4.5rem] z-20 xl:hidden">
            <VerdictBanner scenario={sim.scenario} isModified={sim.isModified} compact />
          </div>
          <div className="xl:sticky xl:top-20 xl:self-start">
            <ScenarioControls sim={sim} />
          </div>
          <motion.div variants={stagger.container} initial="hidden" animate="show" className="min-w-0 space-y-5">
            <motion.div variants={stagger.item} className="hidden xl:block">
              <VerdictBanner scenario={sim.scenario} isModified={sim.isModified} />
            </motion.div>
            <motion.div variants={stagger.item}>
              <ComparisonPanel baseline={sim.baseline} scenario={sim.scenario} horizon={sim.horizon} />
            </motion.div>
            <motion.div variants={stagger.item}>
              <BalanceChart baseline={sim.baseline} scenario={sim.scenario} isModified={sim.isModified} />
            </motion.div>
            <motion.div variants={stagger.item}>
              <Card>
                <CardHeader
                  icon={<MessageSquareText />}
                  title="What changes, in plain language"
                  description={<TrustLabel>Written by ArthoGyan from the numbers above</TrustLabel>}
                  action={
                    <Button size="xs" variant="soft" leftIcon={<Sparkles className="size-3.5" />} loading={save.isPending} onClick={explainWithAssistant}>
                      <span className="hidden sm:inline">{sim.isModified ? 'Save & ask assistant' : 'Ask assistant'}</span>
                      <span className="sm:hidden">Ask</span>
                    </Button>
                  }
                />
                <CardBody className="pt-3">
                  {sim.isModified ? (
                    <ul className="space-y-2.5">
                      {sim.explanation.map((line, i) => (
                        <motion.li
                          key={line}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.05 }}
                          className="flex gap-2.5 text-[13px] leading-6 text-fg"
                        >
                          <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                          {line}
                        </motion.li>
                      ))}
                    </ul>
                  ) : (
                    <p className="flex items-start gap-2.5 text-[13px] leading-6 text-fg-muted">
                      <FlaskConical className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
                      This is the normal plan: the transfer arrives on its expected date with the usual amount. Pick a situation such as “2 weeks late” on the left to see
                      what changes.
                    </p>
                  )}
                </CardBody>
              </Card>
            </motion.div>
            <motion.div variants={stagger.item}>
              <CashTimeline baseline={sim.baseline} scenario={sim.scenario} isModified={sim.isModified} />
            </motion.div>
            <motion.div variants={stagger.item} className="space-y-5">
              <SavedScenarios
                transfer={sim.transfer}
                assumption={sim.assumption!}
                base={sim.base!}
                baseline={sim.baseline}
                scenario={sim.scenario}
                horizon={sim.horizon}
                isModified={sim.isModified}
                onLoad={onLoad}
              />
            </motion.div>
          </motion.div>
        </div>
      )}
    </>
  );
}

function SimulatorSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[400px_minmax(0,1fr)]" aria-busy="true" aria-label="Loading simulator">
      <Card className="space-y-5 p-6">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-24 w-full" />
      </Card>
      <div className="space-y-5">
        <Skeleton className="h-24 rounded-card" />
        <Skeleton className="h-80 rounded-card" />
      </div>
    </div>
  );
}
