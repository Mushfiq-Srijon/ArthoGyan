import { Bell, House, LifeBuoy, Menu, Plus } from 'lucide-react';

const CALLOUTS = [
  { n: 1, title: 'Home', text: 'Goes back to the Home page from any screen.' },
  { n: 2, title: 'Menu', text: 'All pages. On a computer it is always open on the left; on a phone press “Menu” or “More”.' },
  { n: 3, title: 'You are here', text: 'The name of the page you are looking at.' },
  { n: 4, title: 'Help', text: 'Opens this guide. Every page also has a “How does this work?” button.' },
  { n: 5, title: '+ New', text: 'Quickly add money from abroad, a bill or a savings goal from any page.' },
  { n: 6, title: 'Alerts', text: 'Bills that are late or due soon, and money that is delayed.' },
];

function Dot({ n }: { n: number }) {
  return (
    <span className="absolute -right-2 -top-2 grid size-5 place-items-center rounded-full bg-caution-strong text-[11px] font-bold text-[#1a1203] shadow-sm ring-2 ring-surface" aria-hidden>
      {n}
    </span>
  );
}

/** Annotated sketch of the app screen so first-time users know where things are. */
export function ScreenMap() {
  return (
    <figure className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] xl:items-center">
      <div className="mx-auto w-full max-w-xl overflow-hidden rounded-card border border-line bg-bg pt-1 shadow-md" aria-hidden>
        <div className="flex items-center gap-3 border-b border-line bg-surface px-3 py-2.5">
          <span className="relative flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[11px] font-semibold text-fg-muted">
            <House className="size-3.5" /> Home
            <Dot n={1} />
          </span>
          <span className="relative text-[11px] font-semibold text-fg">
            › Bills
            <Dot n={3} />
          </span>
          <span className="ml-auto flex items-center gap-2">
            <span className="relative flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[11px] font-semibold text-fg-muted">
              <LifeBuoy className="size-3.5" /> Help
              <Dot n={4} />
            </span>
            <span className="relative flex items-center gap-1 rounded-lg bg-primary px-2 py-1 text-[11px] font-semibold text-primary-fg">
              <Plus className="size-3.5" /> New
              <Dot n={5} />
            </span>
            <span className="relative grid size-6 place-items-center rounded-lg text-fg-muted">
              <Bell className="size-3.5" />
              <Dot n={6} />
            </span>
          </span>
        </div>
        <div className="flex">
          <div className="relative w-28 shrink-0 space-y-1.5 border-r border-line bg-surface p-2.5 sm:w-36">
            <Dot n={2} />
            <p className="flex items-center gap-1 text-[10px] font-semibold uppercase text-fg-subtle">
              <Menu className="size-3" /> Menu
            </p>
            {['Dashboard', 'Money from abroad', 'Bills & expenses', 'What-if check', 'Monthly plan', 'Savings goals'].map((l, i) => (
              <p key={l} className={`truncate rounded-md px-1.5 py-1 text-[10px] font-medium ${i === 2 ? 'bg-primary-soft text-primary' : 'text-fg-muted'}`}>
                {l}
              </p>
            ))}
          </div>
          <div className="flex-1 space-y-2 p-3">
            <div className="h-3 w-32 rounded bg-fg/80" />
            <div className="h-2 w-48 max-w-full rounded bg-fg-subtle/50" />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="h-14 rounded-lg bg-[linear-gradient(140deg,#16337f,#0d2152)]" />
              <div className="h-14 rounded-lg border border-line bg-surface" />
              <div className="h-14 rounded-lg border border-line bg-surface" />
              <div className="h-14 rounded-lg border border-line bg-surface" />
            </div>
          </div>
        </div>
      </div>
      <figcaption>
        <p className="text-sm font-semibold text-fg">What each part of the screen does</p>
        <ol className="mt-3 space-y-2.5">
          {CALLOUTS.map((c) => (
            <li key={c.n} className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-caution-strong text-xs font-bold text-[#1a1203]" aria-hidden>
                {c.n}
              </span>
              <p className="text-[15px] leading-6 text-fg-muted">
                <span className="font-semibold text-fg">{c.title}:</span> {c.text}
              </p>
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
  );
}
