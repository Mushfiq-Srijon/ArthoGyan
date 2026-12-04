import * as RD from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  icon?: ReactNode;
}

const widths = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-2xl' };

/** Accessible modal (Radix focus management) — centred on desktop, bottom sheet on phones. */
export function Dialog({ open, onOpenChange, title, description, children, footer, size = 'md', icon }: DialogProps) {
  return (
    <RD.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <RD.Portal forceMount>
            <RD.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-[#070d1c]/45 backdrop-blur-[2px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              />
            </RD.Overlay>
            <RD.Content asChild forceMount>
              <motion.div
                className={cn(
                  'fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col rounded-t-[22px] border border-line bg-surface shadow-lg',
                  'sm:inset-0 sm:m-auto sm:h-fit sm:max-h-[88dvh] sm:w-[calc(100%-2rem)] sm:rounded-[20px]',
                  widths[size],
                )}
                initial={{ opacity: 0, y: 28, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.8 }}
              >
                <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line-strong sm:hidden" aria-hidden />
                <div className="flex items-start gap-3 px-5 pb-3 pt-4 sm:px-6 sm:pt-6">
                  {icon && <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary [&>svg]:size-5">{icon}</span>}
                  <div className="min-w-0 flex-1">
                    <RD.Title className="font-display text-lg font-semibold leading-7 text-fg">{title}</RD.Title>
                    {description ? (
                      <RD.Description className="mt-0.5 text-[13px] leading-5 text-fg-muted">{description}</RD.Description>
                    ) : (
                      <RD.Description className="sr-only">{typeof title === 'string' ? title : 'Dialog'}</RD.Description>
                    )}
                  </div>
                  <RD.Close
                    className="-mr-1 -mt-1 grid size-9 shrink-0 place-items-center rounded-lg text-fg-subtle transition-colors hover:bg-surface-2 hover:text-fg"
                    aria-label="Close dialog"
                  >
                    <X className="size-[18px]" />
                  </RD.Close>
                </div>
                <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-5 pb-5 sm:px-6">{children}</div>
                {footer && (
                  <div className="flex flex-col-reverse gap-2 border-t border-line px-5 py-4 sm:flex-row sm:justify-end sm:px-6 [&>*]:w-full sm:[&>*]:w-auto">
                    {footer}
                  </div>
                )}
              </motion.div>
            </RD.Content>
          </RD.Portal>
        )}
      </AnimatePresence>
    </RD.Root>
  );
}

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  side?: 'right' | 'left';
  widthClass?: string;
  hideHeader?: boolean;
}

/** Slide-over panel for detail views and the mobile navigation drawer. */
export function Sheet({ open, onOpenChange, title, description, children, footer, side = 'right', widthClass = 'max-w-md', hideHeader }: SheetProps) {
  const from = side === 'right' ? '100%' : '-100%';
  return (
    <RD.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <RD.Portal forceMount>
            <RD.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-[#070d1c]/40 backdrop-blur-[2px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              />
            </RD.Overlay>
            <RD.Content asChild forceMount>
              <motion.div
                className={cn(
                  'fixed inset-y-0 z-50 flex w-[88vw] flex-col border-line bg-surface shadow-lg sm:w-full',
                  side === 'right' ? 'right-0 border-l' : 'left-0 border-r',
                  widthClass,
                )}
                initial={{ x: from }}
                animate={{ x: 0 }}
                exit={{ x: from }}
                transition={{ type: 'spring', stiffness: 380, damping: 38 }}
              >
                <div className={cn('flex items-start gap-3 border-b border-line px-5 py-4', hideHeader && 'sr-only')}>
                  <div className="min-w-0 flex-1">
                    <RD.Title className="font-display text-base font-semibold text-fg">{title}</RD.Title>
                    {description ? (
                      <RD.Description className="mt-0.5 text-[13px] text-fg-muted">{description}</RD.Description>
                    ) : (
                      <RD.Description className="sr-only">{typeof title === 'string' ? title : 'Panel'}</RD.Description>
                    )}
                  </div>
                  <RD.Close className="grid size-9 place-items-center rounded-lg text-fg-subtle hover:bg-surface-2 hover:text-fg" aria-label="Close panel">
                    <X className="size-[18px]" />
                  </RD.Close>
                </div>
                <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto">{children}</div>
                {footer && <div className="flex gap-2 border-t border-line px-5 py-4">{footer}</div>}
              </motion.div>
            </RD.Content>
          </RD.Portal>
        )}
      </AnimatePresence>
    </RD.Root>
  );
}
