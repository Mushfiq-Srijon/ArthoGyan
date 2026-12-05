import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import type { AssistantContextScope, AssistantConversation, AssistantMessage } from '@/types/domain';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { TrustLabel } from '@/components/ui/Badge';
import { ConfirmDialog, ErrorState } from '@/components/feedback/States';
import { useFormat, useSettings, useUpdateSettings } from '@/hooks/useHousehold';
import { DEFAULT_SETTINGS } from '@/data/seed';
import { cn } from '@/lib/cn';
import { figuresFor } from './facts';
import { useAssistantFacts, useConversations, useDeleteConversation, useSendMessage } from './hooks';
import { AssistantBubble, ThinkingBubble, UserBubble } from './MessageView';
import { Composer, ConsentCard, ContextPanel, ConversationHistory, DemoNotice } from './AssistantPanels';

export const EXAMPLE_PROMPTS = [
  'Can my household cover the next 30 days of planned expenses?',
  'What changes if the next remittance is two weeks late?',
  'Summarize my largest expense categories this month.',
  'Suggest a realistic way to adjust my savings contribution.',
  'Explain my latest saved scenario.',
];

export function AssistantPage() {
  const fmt = useFormat();
  const [params, setParams] = useSearchParams();
  const settingsQuery = useSettings();
  const settings = settingsQuery.data ?? DEFAULT_SETTINGS;
  const updateSettings = useUpdateSettings();
  const { facts, isError } = useAssistantFacts();
  const conversations = useConversations();
  const send = useSendMessage();
  const del = useDeleteConversation();

  const [activeId, setActiveId] = useState<string | null>(null);
  const [scopes, setScopes] = useState<AssistantContextScope[]>(settings.assistantDefaultContext);
  const [pending, setPending] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<AssistantConversation | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Apply the user's default context once settings have loaded; later toggles stay local to this page.
  const appliedDefaults = useRef(false);
  useEffect(() => {
    if (settingsQuery.data && !appliedDefaults.current) {
      appliedDefaults.current = true;
      setScopes(settingsQuery.data.assistantDefaultContext);
    }
  }, [settingsQuery.data]);

  const active = useMemo(() => conversations.data?.find((c) => c.id === activeId) ?? null, [conversations.data, activeId]);
  const consent = settings.assistantConsent;

  function ask(content: string, conversationId = activeId, shared = scopes) {
    if (!facts || !consent) return;
    setPending(content);
    send.mutate(
      {
        conversationId,
        content,
        shareScopes: shared,
        figures: shared.flatMap((s) => figuresFor(s, facts, fmt.base, fmt.date)),
        scopeFacts: facts,
      },
      {
        onSuccess: ({ conversation }) => setActiveId(conversation.id),
        onSettled: () => setPending(null),
      },
    );
  }

  // Deep link: /assistant?prompt=… (e.g. from the simulator) asks once the assistant is ready.
  const prompt = params.get('prompt');
  useEffect(() => {
    if (!prompt || !facts || !consent || send.isPending) return;
    setParams((p) => {
      p.delete('prompt');
      return p;
    }, { replace: true });
    setActiveId(null);
    // Arriving from the simulator to explain a scenario: share the saved scenario too (visible in the context panel).
    const shared: AssistantContextScope[] = /scenario/i.test(prompt) && !scopes.includes('scenario') ? [...scopes, 'scenario'] : scopes;
    setScopes(shared);
    ask(prompt, null, shared);
    // `ask` reads current state; re-running only when the prompt or readiness changes is intended.
  }, [prompt, facts, consent]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [active?.messages.length, pending]);

  const toggleScope = (s: AssistantContextScope) => setScopes((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));
  const messages: AssistantMessage[] = active?.messages ?? [];

  return (
    <>
      <PageHeader
        title="Ask the assistant"
        description="Ask a question about your family’s money in simple words. ArthoGyan works out the numbers; the assistant explains them. It never changes your records."
        help="assistant"
        meta={
          <>
            <TrustLabel>Demo / mock — no AI provider connected</TrustLabel>
            <TrustLabel>Never moves money or changes your data</TrustLabel>
          </>
        }
      />
      {isError ? (
        <Card>
          <ErrorState message="Household figures could not be loaded for the assistant." onRetry={() => window.location.reload()} />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <Card className="flex h-[min(760px,calc(100dvh-13rem))] min-h-[540px] min-w-0 flex-col overflow-hidden">
            <DemoNotice />
            <div ref={scrollRef} className="scrollbar-thin flex-1 space-y-4 overflow-y-auto p-4 sm:p-5" aria-live="polite">
              {!consent ? (
                <ConsentCard loading={updateSettings.isPending} onAccept={() => updateSettings.mutate({ assistantConsent: true })} />
              ) : messages.length === 0 && !pending ? (
                <Welcome onPick={(p) => ask(p)} disabled={!facts || send.isPending} />
              ) : (
                <>
                  {messages.map((m, i) =>
                    m.role === 'user' ? (
                      <UserBubble key={m.id} message={m} />
                    ) : (
                      <AssistantBubble
                        key={m.id}
                        message={m}
                        question={messages[i - 1]}
                        retrying={send.isPending}
                        onRetry={i === messages.length - 1 && messages[i - 1] ? () => ask(messages[i - 1].content) : undefined}
                      />
                    ),
                  )}
                  <AnimatePresence>
                    {pending && (
                      <motion.div key="pending" className="space-y-4" exit={{ opacity: 0 }}>
                        <UserBubble message={{ id: 'pending', conversationId: '', role: 'user', content: pending, structured: null, contextSnapshot: null, status: 'complete', createdAt: '' }} />
                        <ThinkingBubble />
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {!pending && consent && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {EXAMPLE_PROMPTS.slice(0, 4).map((p) => (
                        <PromptChip key={p} text={p} onPick={ask} disabled={!facts || send.isPending} small />
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
            <Composer onSend={(t) => ask(t)} disabled={!consent || !facts} busy={send.isPending} />
          </Card>

          <div className="space-y-5">
            <ContextPanel facts={facts} scopes={scopes} onToggle={toggleScope} />
            <ConversationHistory
              conversations={conversations.data}
              activeId={activeId}
              onSelect={setActiveId}
              onNew={() => setActiveId(null)}
              onDelete={setToDelete}
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete this conversation?"
        loading={del.isPending}
        description={
          toDelete && (
            <>
              “<strong className="text-fg">{toDelete.title}</strong>” and its answers will be removed from this browser. Your household records are not affected.
            </>
          )
        }
        onConfirm={() =>
          toDelete &&
          del.mutate(toDelete.id, {
            onSuccess: () => {
              if (toDelete.id === activeId) setActiveId(null);
              setToDelete(null);
            },
          })
        }
      />
    </>
  );
}

function PromptChip({ text, onPick, disabled, small }: { text: string; onPick: (t: string) => void; disabled: boolean; small?: boolean }) {
  return (
    <motion.button
      type="button"
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.98 }}
      disabled={disabled}
      onClick={() => onPick(text)}
      className={cn(
        'rounded-[14px] border border-line bg-surface text-left text-fg-muted shadow-xs transition-colors hover:border-primary/40 hover:text-fg disabled:opacity-50',
        small ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-3 text-[13px] leading-5',
      )}
    >
      {text}
    </motion.button>
  );
}

function Welcome({ onPick, disabled }: { onPick: (t: string) => void; disabled: boolean }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-auto flex max-w-xl flex-col items-center py-6 text-center">
      <div className="relative mb-4">
        <div className="absolute inset-0 -m-4 rounded-full bg-primary-soft blur-2xl" aria-hidden />
        <span className="relative grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-primary to-navy text-white shadow-md" aria-hidden>
          <Sparkles className="size-6" />
        </span>
      </div>
      <h2 className="text-lg font-semibold text-fg">What would you like to understand?</h2>
      <p className="mt-1 max-w-md text-[13px] leading-5 text-fg-muted">
        Pick a question or write your own. Each answer shows the facts it used, the assumptions it made and anything that was missing.
      </p>
      <div className="mt-5 grid w-full gap-2 sm:grid-cols-2">
        {EXAMPLE_PROMPTS.map((p) => (
          <PromptChip key={p} text={p} onPick={onPick} disabled={disabled} />
        ))}
      </div>
    </motion.div>
  );
}
