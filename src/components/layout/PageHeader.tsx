import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { HelpHint } from '@/components/help/HelpHint';
import type { HelpTopicId } from '@/features/help/content';

interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  meta?: ReactNode;
  /** Shows a “How does this work?” hint linked to this guide topic. */
  help?: HelpTopicId;
}

export function PageHeader({ title, description, actions, meta, help }: PageHeaderProps) {
  useDocumentTitle(title);
  return (
    <motion.header
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="mb-6 flex flex-col gap-4 sm:mb-8 md:flex-row md:items-end md:justify-between"
    >
      <div className="min-w-0">
        <h1 className="text-2xl font-bold leading-tight text-fg sm:text-[28px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[15px] leading-6 text-fg-muted">{description}</p>}
        {(help || meta) && (
          <div className="no-print mt-3 flex flex-wrap items-center gap-2">
            {help && <HelpHint topic={help} />}
            {meta}
          </div>
        )}
      </div>
      {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
    </motion.header>
  );
}

/** Staggered entrance for page sections. */
export const stagger = {
  container: { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } },
  item: {
    hidden: { opacity: 0, y: 12 },
    show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const } },
  },
};
