import type { AssistantService } from '../contracts';
import type { AssistantFacts, AssistantMessageRequest } from '@/types/api';
import type { AssistantConversation, AssistantMessage, AssistantStructuredContent } from '@/types/domain';
import { getDataset, latency, mutate, newId } from './store';
import { formatDate, formatMoney } from '@/lib/format';

/**
 * Mock assistant for Round 1. No AI provider is called. Responses are curated
 * templates filled with figures that ArthoGyan has already calculated
 * deterministically, so the arithmetic never comes from a language model.
 * The future backend will replace this with a provider adapter (blueprint §9).
 */

const clone = <T>(v: T): T => structuredClone(v);
const DISCLAIMER =
  'Demo response generated from curated templates — no AI provider is connected in Round 1. ArthoGyan calculated every figure; this text only explains them. It is planning support, not financial advice.';

type Intent = 'coverage' | 'late' | 'categories' | 'savings' | 'scenario' | 'general';

function detectIntent(text: string): Intent {
  const t = text.toLowerCase();
  if (/(scenario|simulat)/.test(t)) return 'scenario';
  if (/\b(late|delay(ed)?|two weeks|2 weeks)\b/.test(t)) return 'late';
  if (/(categor|largest|biggest|spend|expense)/.test(t)) return 'categories';
  if (/(saving|contribut|goal)/.test(t)) return 'savings';
  if (/(cover|30 days|next month|afford|enough)/.test(t)) return 'coverage';
  return 'general';
}

function m(minor: number, f: AssistantFacts) {
  return formatMoney({ amountMinor: minor, currency: f.currency });
}

function needs(req: AssistantMessageRequest, scope: AssistantMessageRequest['shareScopes'][number], label: string, missing: string[]) {
  if (!req.shareScopes.includes(scope)) {
    missing.push(`${label} were not shared with the assistant for this question.`);
    return false;
  }
  return true;
}

function compose(req: AssistantMessageRequest): AssistantStructuredContent {
  const f = req.scopeFacts;
  const intent = detectIntent(req.content);
  const observations: string[] = [];
  const suggestions: string[] = [];
  const assumptions: string[] = [`Figures are in ${f.currency} and calculated on ${formatDate(f.today)} from the household's recorded data.`];
  const missing: string[] = [];
  let summary = '';

  const hasMonth = needs(req, 'monthSummary', 'Monthly totals', intent === 'categories' || intent === 'general' ? missing : []);
  const hasExpected = needs(req, 'expectedRemittances', 'Expected transfers', intent === 'coverage' || intent === 'late' ? missing : []);
  const hasObligations = needs(req, 'unpaidObligations', 'Unpaid obligations', intent === 'coverage' || intent === 'late' ? missing : []);
  const hasGoals = needs(req, 'goals', 'Savings goals', intent === 'savings' ? missing : []);
  const hasScenario = needs(req, 'scenario', 'Saved scenarios', intent === 'scenario' ? missing : []);

  switch (intent) {
    case 'coverage': {
      if (!hasObligations) {
        summary = 'I can’t assess the next 30 days without the household’s unpaid obligations. Share them in the context panel and ask again.';
        break;
      }
      const inflow = hasExpected && f.nextTransfer ? f.nextTransfer.amountMinor : 0;
      const totalAvailable = f.availableMinor + inflow;
      summary =
        f.next30Shortfall > 0
          ? `Planned obligations over the next 30 days total ${m(f.next30ObligationsMinor, f)}. With current cash and the expected transfer on its estimated date, the plan dips short by up to ${m(f.next30Shortfall, f)} at one point, so timing — not the total — is the main pressure.`
          : `Yes, on current records. ${f.next30Count} planned obligations totalling ${m(f.next30ObligationsMinor, f)} fall in the next 30 days, and cash on hand (${m(f.availableMinor, f)})${hasExpected && f.nextTransfer ? ` plus the expected transfer (${m(inflow, f)})` : ''} covers them on their due dates.`;
      observations.push(`Available cash today: ${m(f.availableMinor, f)} (received transfers minus paid expenses).`);
      if (hasExpected && f.nextTransfer)
        observations.push(
          `Next transfer: ${m(f.nextTransfer.amountMinor, f)} from ${f.nextTransfer.label}, currently ${f.nextTransfer.status.toLowerCase()} with an estimated date of ${formatDate(f.nextTransfer.date)}.`,
        );
      observations.push(`Total available for the period if the transfer arrives: ${m(totalAvailable, f)}.`);
      suggestions.push('Keep the rent and school-fee dates in view; they are the largest fixed payments in the window.');
      suggestions.push('Run the simulator with a later arrival date to see how much buffer the household has.');
      assumptions.push('Expected transfers are counted only from their estimated arrival date, never before.');
      break;
    }
    case 'late': {
      if (!hasExpected || !hasObligations || !f.lateScenario) {
        summary = 'To explain a late transfer I need both expected transfers and unpaid obligations. Please share them in the context panel.';
        break;
      }
      const s = f.lateScenario;
      summary =
        s.shortfallMinor > 0
          ? `If the next transfer arrives ${s.delayDays} days later than currently estimated, ${s.firstAtRisk ?? 'an obligation'} (due ${s.firstAtRiskDate ? formatDate(s.firstAtRiskDate) : 'soon'}) would fall due before the money arrives, creating a temporary gap of up to ${m(s.shortfallMinor, f)}.`
          : `A ${s.delayDays}-day delay would still leave every obligation covered on time from cash on hand.`;
      observations.push(`ArthoGyan’s simulator calculated this by moving only the transfer date and keeping amounts unchanged.`);
      observations.push(`Savings that could still be set aside on schedule: ${m(s.savingsCoveredMinor, f)} of ${m(s.savingsPlannedMinor, f)}.`);
      if (s.shortfallMinor > 0) {
        suggestions.push(`Ask whether ${s.firstAtRisk ?? 'that payment'} can be paid a few days later, or set aside ${m(s.shortfallMinor, f)} beforehand.`);
        suggestions.push('Consider moving this month’s savings deposit until after the transfer arrives — this is your decision, not an automatic change.');
      }
      assumptions.push(`A ${s.delayDays}-day delay is a hypothetical scenario, not a prediction of when the transfer will arrive.`);
      break;
    }
    case 'categories': {
      if (!hasMonth) {
        summary = 'Share the monthly summary in the context panel and I can break down the largest categories.';
        break;
      }
      const top = f.topCategories.slice(0, 3);
      summary = top.length
        ? `This month’s largest paid categories are ${top.map((c) => `${c.label} (${m(c.amountMinor, f)}, ${Math.round(c.share)}%)`).join(', ')}, out of ${m(f.monthSpentMinor, f)} paid so far.`
        : 'No paid expenses are recorded for this month yet.';
      for (const c of f.topCategories.slice(0, 5)) observations.push(`${c.label}: ${m(c.amountMinor, f)} — ${Math.round(c.share)}% of paid spending.`);
      suggestions.push('Housing and education are usually fixed; groceries and transport are where small weekly changes add up.');
      assumptions.push('Only expenses marked as paid this month are included; unpaid bills are excluded.');
      break;
    }
    case 'savings': {
      if (!hasGoals) {
        summary = 'Share your savings goals in the context panel so I can compare contributions with what each goal needs.';
        break;
      }
      const behind = f.goals.filter((g) => g.health === 'needs-adjustment');
      summary = behind.length
        ? `${behind.length === 1 ? 'One goal needs' : `${behind.length} goals need`} attention. ${behind.map((g) => `${g.name} needs about ${m(g.requiredMonthlyMinor, f)} a month but the plan sets aside ${m(g.plannedMinor, f)}`).join('; ')}.`
        : 'All active goals are on track with their planned monthly contributions.';
      for (const g of f.goals) observations.push(`${g.name}: ${m(g.remainingMinor, f)} remaining, needs ${m(g.requiredMonthlyMinor, f)}/month, planned ${m(g.plannedMinor, f)}.`);
      if (behind.length) {
        suggestions.push('A realistic option is to extend the target date rather than raise the monthly amount during months with uncertain transfers.');
        suggestions.push('Alternatively, raise the contribution only in months when the transfer has already been received.');
      }
      assumptions.push('Goal balances are what you recorded; ArthoGyan does not hold money in an account.');
      break;
    }
    case 'scenario': {
      if (!hasScenario || !f.savedScenario) {
        summary = f.savedScenario
          ? 'Share saved scenarios in the context panel and I will explain the latest one.'
          : 'There is no saved scenario yet. Save one in the simulator and ask again.';
        break;
      }
      const s = f.savedScenario;
      const late = s.delayDays > 0;
      const smaller = s.transferNetMinor < s.baselineTransferNetMinor;
      const change = [late && `arrives ${s.delayDays} days later (${formatDate(s.transferDate)})`, smaller && `brings ${m(s.baselineTransferNetMinor - s.transferNetMinor, f)} less`]
        .filter(Boolean)
        .join(' and ');
      summary =
        s.shortfallMinor > 0
          ? `In “${s.name}”, the transfer ${change || 'changes'}, so some payments fall due before the money is there. The plan shows a temporary shortfall of up to ${m(s.shortfallMinor, f)}${s.baselineShortfallMinor === 0 ? ', compared with none in the baseline' : ''}.`
          : `In “${s.name}”, the transfer ${change || 'is unchanged'}, and every obligation can still be paid on time. The window ends at ${m(s.projectedEndMinor, f)}.`;
      observations.push(`${s.obligationsCovered} of ${s.obligationsTotal} obligations can be paid on their due dates from cash on hand.`);
      observations.push(`Net amount received: ${m(s.transferNetMinor, f)} (baseline ${m(s.baselineTransferNetMinor, f)}).`);
      observations.push(`Savings that can be set aside on schedule: ${m(s.savingsCoveredMinor, f)} of ${m(s.savingsPlannedMinor, f)}.`);
      if (s.shortfallMinor > 0) {
        suggestions.push(`Keep about ${m(s.shortfallMinor, f)} available before the transfer date, or ask whether the earliest large payment can move a few days.`);
        suggestions.push('Postponing this month’s savings deposit until the transfer arrives is one option — it is your decision, not an automatic change.');
      } else {
        suggestions.push('This scenario leaves the plan intact; you could test a longer delay to find where it starts to break.');
      }
      assumptions.push('A saved scenario is hypothetical. It is not a prediction of when or how much money will arrive.');
      assumptions.push('Figures are as saved in the simulator; reload the scenario there to recalculate with today’s records.');
      break;
    }
    default: {
      summary = `Here is the household picture for ${f.period}: ${m(f.receivedMinor, f)} received so far${hasExpected ? ` and ${m(f.expectedMinor, f)} still expected` : ''}, with ${m(f.availableMinor, f)} available today.`;
      observations.push('Ask about the next 30 days, a late transfer, your largest categories or savings contributions.');
      suggestions.push('Try one of the example questions below for a more specific explanation.');
    }
  }

  return {
    summary,
    observations,
    suggestions,
    assumptions,
    missingInformation: missing,
    confidenceNote:
      missing.length > 0
        ? 'Lower confidence: some context was not shared.'
        : 'Based only on recorded and expected figures; actual transfer timing may differ.',
    disclaimer: DISCLAIMER,
  };
}

function titleFrom(text: string) {
  const t = text.trim().replace(/\s+/g, ' ');
  return t.length > 48 ? `${t.slice(0, 46)}…` : t;
}

export const mockAssistantService: AssistantService = {
  isLive: false,
  async listConversations() {
    await latency(150);
    return clone([...getDataset().conversations].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)));
  },
  async sendMessage(req) {
    const outage = getDataset().settings.simulateAssistantOutage;
    await latency(outage ? 900 : 1300);
    const createdAt = new Date().toISOString();
    const conversation = mutate((d) => {
      let convo: AssistantConversation | undefined = req.conversationId ? d.conversations.find((c) => c.id === req.conversationId) : undefined;
      if (!convo) {
        convo = { id: newId('conv'), householdId: d.household.id, title: titleFrom(req.content), createdAt, messages: [] };
        d.conversations.push(convo);
      }
      // Retrying a failed answer replaces the failed pair instead of duplicating it.
      const last = convo.messages[convo.messages.length - 1];
      const prev = convo.messages[convo.messages.length - 2];
      if (last?.status === 'error' && prev?.role === 'user' && prev.content === req.content) convo.messages.splice(-2, 2);

      const userMsg: AssistantMessage = {
        id: newId('msg'),
        conversationId: convo.id,
        role: 'user',
        content: req.content,
        structured: null,
        contextSnapshot: { period: req.scopeFacts.period, shared: req.shareScopes, figures: req.figures },
        status: 'complete',
        createdAt,
      };
      const reply: AssistantMessage = outage
        ? {
            id: newId('msg'),
            conversationId: convo.id,
            role: 'assistant',
            content: 'The assistant service did not respond in time. Your household data was not changed.',
            structured: null,
            contextSnapshot: null,
            status: 'error',
            createdAt,
          }
        : (() => {
            const structured = compose(req);
            return {
              id: newId('msg'),
              conversationId: convo.id,
              role: 'assistant' as const,
              content: structured.summary,
              structured,
              contextSnapshot: null,
              status: 'complete' as const,
              createdAt,
            };
          })();
      convo.messages.push(userMsg, reply);
      return convo;
    });
    return { conversation: clone(conversation) };
  },
  async deleteConversation(id) {
    await latency(200);
    mutate((d) => {
      d.conversations = d.conversations.filter((c) => c.id !== id);
    });
  },
};
