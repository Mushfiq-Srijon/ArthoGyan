import { useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp, History, MessageSquarePlus, ShieldCheck, SlidersHorizontal, Trash } from 'lucide-react';
import type { AssistantFacts } from '@/types/api';
import type { AssistantContextScope, AssistantConversation } from '@/types/domain';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { TrustLabel } from '@/components/ui/Badge';
import { Checkbox } from '@/components/ui/Form';
import { Skeleton } from '@/components/ui/Display';
import { EmptyState } from '@/components/feedback/States';
import { useFormat } from '@/hooks/useHousehold';
import { timeAgo } from '@/lib/format';
import { cn } from '@/lib/cn';
import { figuresFor, SCOPE_META, SCOPE_ORDER } from './facts';

export function ContextPanel({ facts, scopes, onToggle }: { facts: AssistantFacts | null; scopes: AssistantContextScope[]; onToggle: (s: AssistantContextScope) => void }) {
  const { base, date, month } = useFormat();
  return (
    <Card>
      <CardHeader icon={<SlidersHorizontal />} title="Context shared" description={facts ? `${month(facts.period)} · figures in ${facts.currency}` : 'Loading household figures…'} />
      <CardBody className="space-y-3 pt-3">
        <p className="text-xs leading-5 text-fg-muted">Choose what the assistant may use. Only these calculated figures are sent with your question — never full transaction histories.</p>
        {!facts ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : (
          <ul className="space-y-2">
            {SCOPE_ORDER.map((scope) => {
              const on = scopes.includes(scope);
              return (
                <li key={scope} className={cn('rounded-[14px] border p-3 transition-colors', on ? 'border-primary/40 bg-primary-soft/40' : 'border-line')}>
                  <Checkbox checked={on} onChange={() => onToggle(scope)} label={SCOPE_META[scope].label} description={SCOPE_META[scope].description} />
                  <AnimatePresence initial={false}>
                    {on && (
                      <motion.dl initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden pl-7">
                        <div className="space-y-1 pt-2">
                          {figuresFor(scope, facts, base, date).map((f) => (
                            <div key={f.label} className="flex justify-between gap-3 text-xs">
                              <dt className="truncate text-fg-subtle">{f.label}</dt>
                              <dd className="tabular shrink-0 font-medium text-fg">{f.value}</dd>
                            </div>
                          ))}
                        </div>
                      </motion.dl>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

interface HistoryProps {
  conversations: AssistantConversation[] | undefined;
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (c: AssistantConversation) => void;
}

export function ConversationHistory({ conversations, activeId, onSelect, onNew, onDelete }: HistoryProps) {
  return (
    <Card>
      <CardHeader
        icon={<History />}
        title="Conversations"
        description="Stored in this browser"
        action={
          <Button size="xs" variant="soft" leftIcon={<MessageSquarePlus className="size-3.5" />} onClick={onNew}>
            New
          </Button>
        }
      />
      <CardBody className="pt-3">
        {!conversations ? (
          <Skeleton className="h-16 w-full" />
        ) : conversations.length === 0 ? (
          <EmptyState compact icon={<History />} title="No conversations yet" description="Your questions and the answers appear here." />
        ) : (
          <ul className="space-y-1">
            {conversations.map((c) => (
              <li key={c.id} className="group flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSelect(c.id)}
                  aria-current={c.id === activeId ? 'true' : undefined}
                  className={cn(
                    'min-w-0 flex-1 rounded-[10px] px-2.5 py-2 text-left transition-colors',
                    c.id === activeId ? 'bg-primary-soft text-primary' : 'text-fg hover:bg-surface-2',
                  )}
                >
                  <span className="block truncate text-[13px] font-medium">{c.title}</span>
                  <span className="block text-[11px] text-fg-subtle">
                    {timeAgo(c.createdAt)} · {c.messages.length / 2} question{c.messages.length === 2 ? '' : 's'}
                  </span>
                </button>
                <Button size="icon-sm" variant="ghost" aria-label={`Delete conversation “${c.title}”`} onClick={() => onDelete(c)}>
                  <Trash className="size-3.5" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

export function ConsentCard({ onAccept, loading }: { onAccept: () => void; loading: boolean }) {
  const [checked, setChecked] = useState(false);
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-lg rounded-card border border-line bg-surface-2/60 p-5">
      <p className="flex items-center gap-2 text-sm font-semibold text-fg">
        <ShieldCheck className="size-4 text-positive" aria-hidden /> Before you ask
      </p>
      <ul className="mt-2 space-y-1.5 text-[13px] leading-5 text-fg-muted">
        <li>• When a live AI provider is connected, the figures you choose in “Context shared” are sent to it with your question. Nothing else is sent.</li>
        <li>• In this Round 1 demo no provider is connected: answers are curated templates and nothing leaves your browser.</li>
        <li>• Answers explain numbers ArthoGyan has already calculated. They are planning support, not financial advice, and never change your data.</li>
      </ul>
      <div className="mt-4">
        <Checkbox checked={checked} onChange={setChecked} label="I understand and agree to share the selected figures" />
      </div>
      <Button className="mt-4 w-full sm:w-auto" disabled={!checked} loading={loading} onClick={onAccept}>
        Start using the assistant
      </Button>
    </motion.div>
  );
}

export function Composer({ onSend, disabled, busy }: { onSend: (text: string) => void; disabled: boolean; busy: boolean }) {
  const [text, setText] = useState('');
  const ref = useRef<HTMLTextAreaElement>(null);
  const max = 500;
  const send = () => {
    const t = text.trim();
    if (!t || disabled || busy) return;
    onSend(t);
    setText('');
    ref.current?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };
  return (
    <form
      className="border-t border-line p-3 sm:p-4"
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <label htmlFor="assistant-input" className="sr-only">
        Ask about your household plan
      </label>
      <div className="flex items-end gap-2 rounded-[16px] border border-line bg-surface px-3 py-2 shadow-xs transition-[border-color,box-shadow] focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/20">
        <textarea
          id="assistant-input"
          ref={ref}
          rows={1}
          value={text}
          maxLength={max}
          disabled={disabled}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKey}
          placeholder={disabled ? 'Agree to the note above to start' : 'Ask about the next 30 days, a late transfer, spending or savings…'}
          className="max-h-32 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-sm leading-6 text-fg placeholder:text-fg-subtle focus:outline-none disabled:cursor-not-allowed"
        />
        <Button type="submit" size="icon-sm" aria-label="Send question" disabled={disabled || !text.trim()} loading={busy} className="mb-0.5">
          {!busy && <ArrowUp className="size-4" />}
        </Button>
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2 px-1 text-[11px] text-fg-subtle">
        <span>Enter to send · Shift + Enter for a new line</span>
        <span className="tabular">
          {text.length}/{max}
        </span>
      </div>
    </form>
  );
}

export function DemoNotice() {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-line bg-caution-soft/50 px-4 py-2.5 text-xs text-fg-muted sm:px-5">
      <TrustLabel>Mock assistant</TrustLabel>
      No AI provider is connected in Round 1. Responses are curated templates filled with figures ArthoGyan calculated.
    </div>
  );
}
