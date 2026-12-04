import type { Remittance } from '@/types/domain';
import { baselineAssumption, projectScenario, type ScenarioInputs } from '@/lib/finance/scenario';
import { isPending } from '@/lib/finance/ledger';

export interface PlanningInsight {
  tone: 'positive' | 'caution' | 'info';
  headline: string;
  body: string[];
  /** The transfer the insight is about, if any — used to deep-link to the simulator. */
  transferId: string | null;
}

interface Fmt {
  money: (minor: number) => string;
  date: (d: string) => string;
}

/**
 * Deterministic, rule-based planning insight (blueprint §4.1).
 * It is computed by ArthoGyan's own calculations — never presented as AI analysis.
 */
export function buildPlanningInsight(inputs: ScenarioInputs, remittances: Remittance[], f: Fmt): PlanningInsight {
  const next = remittances.filter(isPending).sort((a, b) => (a.expectedDate < b.expectedDate ? -1 : 1))[0];
  const base = projectScenario(inputs, next ? baselineAssumption(next) : null);

  if (!next) {
    return {
      tone: base.shortfallMinor > 0 ? 'caution' : 'info',
      headline: 'No transfer is expected in the next 30 days',
      body: [
        `Cash on hand is ${f.money(inputs.startingBalanceMinor)}. ${base.obligationsCovered} of ${base.obligationsTotal} upcoming obligations can be paid from it.`,
        'Add an expected transfer to see how it changes the plan.',
      ],
      transferId: null,
    };
  }

  const late = projectScenario(inputs, { ...baselineAssumption(next), delayDays: 7 });
  const body: string[] = [];
  const status = next.status === 'delayed' ? 'delayed transfer' : 'expected transfer';

  if (base.shortfallMinor > 0) {
    const first = base.atRisk[0];
    body.push(
      `Even with the ${status} from ${next.senderLabel} on ${f.date(base.transferDate)}, ${first?.label ?? 'an obligation'} creates a gap of up to ${f.money(base.shortfallMinor)} on ${f.date(base.lowestBalanceDate)}.`,
    );
    body.push('Review the timing of that payment or the savings deposit in the simulator.');
    return { tone: 'caution', headline: 'Timing gap ahead', body, transferId: next.id };
  }

  body.push(
    `Cash on hand (${f.money(inputs.startingBalanceMinor)}) plus the ${status} from ${next.senderLabel} (est. ${f.date(base.transferDate)}) covers all ${base.obligationsTotal} obligations in the next ${inputs.horizonDays} days.`,
  );
  if (late.shortfallMinor > 0) {
    const first = late.atRisk[0];
    body.push(
      `If it slips another week, ${first?.label ?? 'an obligation'} (due ${f.date(first?.scheduledDate ?? late.lowestBalanceDate)}) would come first — a temporary gap of about ${f.money(late.shortfallMinor)}.`,
    );
    return { tone: 'caution', headline: 'Covered — but sensitive to timing', body, transferId: next.id };
  }
  body.push(`Even a one-week delay keeps every obligation covered. Projected balance after ${inputs.horizonDays} days: ${f.money(base.projectedEndMinor)}.`);
  return { tone: 'positive', headline: 'Next 30 days look covered', body, transferId: next.id };
}
