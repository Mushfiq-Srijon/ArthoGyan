import { Link } from 'react-router-dom';
import { ArrowRight, CircleHelp, X } from 'lucide-react';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@/components/ui/Menu';
import { helpTopic, type GlossaryKey, type HelpTopicId, GLOSSARY } from '@/features/help/content';
import { cn } from '@/lib/cn';

/**
 * “How does this work?” — a short, numbered explanation shown in place,
 * with a link to the full step-by-step guide for the same feature.
 */
export function HelpHint({ topic, label = 'How does this work?', className }: { topic: HelpTopicId; label?: string; className?: string }) {
  const t = helpTopic(topic);
  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          'inline-flex h-9 items-center gap-1.5 rounded-full border border-primary/25 bg-primary-soft px-3.5 text-[13px] font-semibold text-primary transition-colors hover:border-primary/50 hover:bg-primary/15',
          className,
        )}
      >
        <CircleHelp className="size-4" aria-hidden />
        {label}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(92vw,380px)] p-0">
        <div className="flex items-start gap-3 border-b border-line px-5 py-4">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary" aria-hidden>
            <t.icon className="size-[18px]" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold text-fg">{t.title}</p>
            <p className="mt-0.5 text-[13px] leading-5 text-fg-muted">{t.what}</p>
          </div>
          <PopoverClose className="-mr-1 grid size-8 place-items-center rounded-lg text-fg-subtle hover:bg-surface-2 hover:text-fg" aria-label="Close help">
            <X className="size-4" />
          </PopoverClose>
        </div>
        <ol className="space-y-2.5 px-5 py-4">
          {t.quick.map((s, i) => (
            <li key={s} className="flex gap-3 text-sm leading-6 text-fg">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-fg" aria-hidden>
                {i + 1}
              </span>
              {s}
            </li>
          ))}
        </ol>
        <div className="border-t border-line px-5 py-3">
          <Link to={`/help#${t.id}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
            Read the full step-by-step guide <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** An unfamiliar word with a dotted underline; tapping it shows a one-line meaning. */
export function Term({ k, children }: { k: GlossaryKey; children?: React.ReactNode }) {
  const g = GLOSSARY[k];
  return (
    <Popover>
      <PopoverTrigger
        className="cursor-help rounded-sm underline decoration-fg-subtle decoration-dotted underline-offset-4 hover:decoration-primary"
        aria-label={`${g.term}: what does this mean?`}
      >
        {children ?? g.term}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(88vw,300px)] px-4 py-3">
        <p className="text-sm font-semibold text-fg">{g.term}</p>
        <p className="mt-1 text-[13px] leading-5 text-fg-muted">{g.text}</p>
      </PopoverContent>
    </Popover>
  );
}
