import { useState } from 'react';
import { motion } from 'motion/react';
import { ChevronDown, CircleHelp, ClipboardCheck, Lightbulb, ListChecks, RefreshCw, Sparkles, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import type { AssistantContextSnapshot, AssistantMessage } from '@/types/domain';
import { TrustLabel } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

const appear = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] as const } };

export function UserBubble({ message }: { message: AssistantMessage }) {
  return (
    <motion.div {...appear} className="flex justify-end">
      <div className="max-w-[85%] rounded-[18px] rounded-br-md bg-primary px-4 py-2.5 text-sm leading-6 text-primary-fg shadow-xs">{message.content}</div>
    </motion.div>
  );
}

function Section({ icon, title, items, tone = 'default', tag }: { icon: ReactNode; title: string; items: string[]; tone?: 'default' | 'caution'; tag?: ReactNode }) {
  if (items.length === 0) return null;
  return (
    <section className={cn('rounded-2xl border p-3.5', tone === 'caution' ? 'border-caution/30 bg-caution-soft/60' : 'border-line bg-surface-2/50')}>
      <h4 className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-fg">
        <span className={cn('[&>svg]:size-3.5', tone === 'caution' ? 'text-caution' : 'text-primary')} aria-hidden>
          {icon}
        </span>
        {title}
        {tag}
      </h4>
      <ul className="space-y-1.5">
        {items.map((t) => (
          <li key={t} className="flex gap-2 text-[13px] leading-5 text-fg-muted">
            <span className="mt-2 size-1 shrink-0 rounded-full bg-fg-subtle" aria-hidden />
            {t}
          </li>
        ))}
      </ul>
    </section>
  );
}

function FiguresConsidered({ snapshot }: { snapshot: AssistantContextSnapshot }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex items-center gap-1 text-xs font-medium text-fg-muted hover:text-fg"
      >
        <ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} aria-hidden />
        Figures shared for this question ({snapshot.figures.length})
      </button>
      {open && (
        <motion.dl initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-2 grid gap-x-4 gap-y-1 overflow-hidden text-xs sm:grid-cols-2">
          {snapshot.figures.map((f) => (
            <div key={f.label} className="flex justify-between gap-3 border-b border-dashed border-line py-1">
              <dt className="text-fg-subtle">{f.label}</dt>
              <dd className="tabular text-right font-medium text-fg">{f.value}</dd>
            </div>
          ))}
        </motion.dl>
      )}
    </div>
  );
}

export function AssistantBubble({ message, question, onRetry, retrying }: { message: AssistantMessage; question?: AssistantMessage; onRetry?: () => void; retrying?: boolean }) {
  if (message.status === 'error') {
    return (
      <motion.div {...appear} role="alert" className="max-w-[92%] rounded-[18px] rounded-bl-md border border-negative/30 bg-negative-soft p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-fg">
          <TriangleAlert className="size-4 text-negative" aria-hidden /> No response
        </p>
        <p className="mt-1 text-[13px] leading-5 text-fg-muted">{message.content}</p>
        {onRetry && (
          <Button size="xs" variant="secondary" className="mt-3" leftIcon={<RefreshCw className="size-3.5" />} loading={retrying} onClick={onRetry}>
            Retry
          </Button>
        )}
      </motion.div>
    );
  }
  const s = message.structured;
  return (
    <motion.article {...appear} className="max-w-[94%] space-y-3 rounded-[18px] rounded-bl-md border border-line bg-surface p-4 shadow-xs" aria-label="Assistant response">
      <header className="flex flex-wrap items-center gap-2">
        <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-primary to-navy text-white" aria-hidden>
          <Sparkles className="size-3.5" />
        </span>
        <span className="text-[13px] font-semibold text-fg">ArthoGyan assistant</span>
        <TrustLabel>Demo response · curated template, not live AI</TrustLabel>
      </header>
      <p className="text-sm leading-6 text-fg">{s?.summary ?? message.content}</p>
      {s && (
        <motion.div initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }} className="space-y-2.5">
          {[
            <Section key="o" icon={<ListChecks />} title="Facts from your records" items={s.observations} tag={<TrustLabel>Calculated by ArthoGyan</TrustLabel>} />,
            <Section key="s" icon={<Lightbulb />} title="Options to consider" items={s.suggestions} tag={<TrustLabel>Suggestion · your decision</TrustLabel>} />,
            <Section key="a" icon={<ClipboardCheck />} title="Assumptions" items={s.assumptions} />,
            <Section key="m" icon={<CircleHelp />} title="Missing information" items={s.missingInformation} tone="caution" />,
          ].map((el) => (
            <motion.div key={el.key} variants={{ hidden: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0 } }}>
              {el}
            </motion.div>
          ))}
        </motion.div>
      )}
      {s && (
        <footer className="space-y-2 border-t border-line pt-3">
          <p className="text-xs font-medium text-fg-muted">{s.confidenceNote}</p>
          <p className="text-[11px] leading-4 text-fg-subtle">{s.disclaimer}</p>
          {question?.contextSnapshot && question.contextSnapshot.figures.length > 0 && <FiguresConsidered snapshot={question.contextSnapshot} />}
        </footer>
      )}
    </motion.article>
  );
}

export function ThinkingBubble() {
  return (
    <motion.div {...appear} className="flex max-w-[80%] items-center gap-3 rounded-[18px] rounded-bl-md border border-line bg-surface px-4 py-3 shadow-xs" role="status">
      <span className="flex gap-1" aria-hidden>
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="size-1.5 rounded-full bg-primary"
            animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
            transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
          />
        ))}
      </span>
      <span className="text-[13px] text-fg-muted">Explaining figures calculated by ArthoGyan…</span>
    </motion.div>
  );
}
