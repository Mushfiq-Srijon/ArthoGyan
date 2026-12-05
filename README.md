# ArthoGyan

**Intelligent remittance and household financial planning.**

ArthoGyan helps households whose income depends on irregular remittances answer one question before they make a decision:
*“If the transfer is late or smaller than expected, which expenses can we still cover — and what happens to our savings?”*

> **Status: Hackathon Round 1 — frontend complete; backend and live AI integration pending.**
> Everything runs in the browser on a fictional, seeded household. There is no server, no database, no real
> authentication, no money movement and no AI provider. Simulated features are labelled as such in the interface.

---

## Run it locally

Requirements: **Node.js 20+** and npm.

```bash
npm install          # install dependencies
npm run dev          # start the dev server → http://localhost:5173
```

Other scripts:

```bash
npm run build        # type-check and create a production build in dist/
npm run preview      # serve the production build → http://localhost:4173
npm test             # run the unit tests (Vitest)
npm run typecheck    # TypeScript only
```

No environment variables are needed. `.env.example` only documents `VITE_DATA_SOURCE=mock`; never put API keys in
frontend env files.

---

## 3-minute demo script

1. **Home → “Get started”** (or **Sign in** at `/login` → “Open the demo family”). No real sign-in exists.
   Show **“How to use this app”** to open the User Guide.
2. **Dashboard** — the “Your family today” sentence, the getting-started steps, the “What do you want to do?” buttons,
   money available now vs **still coming**, bills due soon, recent activity and the money in/out chart.
3. **Money from abroad** — Karim’s transfer is **Delayed** and kept out of money available now. Open it to see sent vs
   received amounts, fee and the *illustrative* exchange rate. “Add money from abroad” is a four-step form.
4. **Bills & expenses** — regular monthly bills, paid vs not paid yet, category breakdown and filters.
5. **What-if check** — press **“2 weeks late”** or **“Late and smaller”**. Rent now falls due before the money arrives:
   normal plan vs what if, day-by-day chart, timeline and a plain-language explanation. Save two situations to compare.
6. **“Save & ask assistant”** — agree to the consent note; the mock assistant explains the saved situation, separating
   facts (calculated by ArthoGyan) from suggestions, assumptions and missing information.
7. Finish on **Monthly plan** or **Savings goals** (adjust a goal that falls short).

Use **Settings → Privacy & data → Reset demo data** (or the phone menu) to restore the original family at any time.

---

## Screens and routes

| Route | Screen | Highlights |
| --- | --- | --- |
| `/` | Home | Welcome, who it is for, feature cards, how it works, help, FAQ, trust and support |
| `/help` | User guide | Searchable step-by-step manual: “Know your screen” diagram, 13 topics, FAQ, problems & solutions |
| `/login` | Sign in | “Open the demo family” — clearly not real authentication; explains how accounts will work |
| `/dashboard` | Dashboard | Plain-language summary, getting-started steps, service buttons, summary cards, bills due soon, money still coming, 30-day check, money in/out chart, activity |
| `/remittances` | Money from abroad | Search, status/date filters, sort, four-step add/edit form, delete with confirmation, detail panel, sent vs received, fees, rate source |
| `/expenses` | Bills & expenses | Month/category/status filters, regular bills, mark paid with undo, category chart |
| `/budget` | Monthly plan | Month stepper, live totals, over-allocation warning (values never auto-changed), plan vs actual, money left at month end |
| `/simulator` | What-if check | Ready-made situations, delay and amount controls, fee/exchange rate under “More options”, normal plan vs what if, daily chart, timeline, explanation, saved situations and comparison |
| `/goals` | Savings goals | Create/edit/archive/delete, contributions, progress, feasibility with user-chosen adjustments |
| `/assistant` | Ask the assistant (mock) | Consent, context panel, example prompts, structured answers, history, loading/error/retry |
| `/reports` | Reports | 3/6/12-month range, trend, categories, remittance history, goals, written summary, **CSV export** and **print** |
| `/sender-view` | Family abroad view | Read-only household needs around the sender’s transfer with a timing/amount what-if |
| `/settings` | Settings | Family profile, **text size**, theme, number/date/currency format, alerts, assistant consent, JSON export, demo reset |

Global shell: a labelled **Home** button (to the public homepage) and **Help** button on every screen, a
Home › Dashboard › Page breadcrumb, sidebar grouped as Everyday / Plan ahead / Understand / Account (desktop),
menu drawer with page descriptions + bottom tab bar (phones), **New** menu (add money from abroad, add a bill, create a
goal, check what if), alerts, theme toggle, profile menu and a persistent demo banner.

## Designed for everyday families

The target users are Bangladeshi families who receive money from relatives abroad, including older parents and people
who mostly use a phone. The interface is built so they do not need anyone to explain it:

* **Plain English** names (“Money from abroad”, “Bills & expenses”, “What-if check”) and short descriptions under menu items.
* **Help where it is needed:** every page has a “How does this work?” button with three short steps and a link to the
  matching part of the User Guide; unfamiliar words such as “projected” can be tapped for a one-line meaning.
* **Most-used actions first:** big, labelled service buttons on the Dashboard; advanced options (fees, exchange rates,
  reference numbers) are folded away until needed.
* **Long forms in small steps:** the transfer form is split into four numbered steps with plain error messages.
* **Clear feedback:** every save says what changed and where to see it; marking a bill paid can be undone; deletes ask first.
* **Large text option** (Settings or the phone menu), labelled icons, 44 px touch targets, and the answer pinned at the
  top of the What-if check on phones.

## User roles

* **Household planner** (Salma, the demo persona) — the full application.
* **Family member abroad** (Karim, Nasrin) — `/sender-view` previews what a sender would see. Sharing with senders needs
  real accounts and arrives in a later stage.

---

## Architecture

React 19 + TypeScript + Vite, Tailwind CSS v4 design tokens, React Router, TanStack Query, React Hook Form + Zod,
Recharts, Motion, Radix primitives (dialog, menu, popover), Lucide icons, Sonner toasts, date-fns. Tests: Vitest.

```
src/
  app/            router, layout, providers (theme, query), global quick actions
  components/     layout (shell, sidebar, mobile nav), ui (buttons, forms, dialogs…), charts, feedback, domain badges
  features/       one folder per screen: page + components + hooks + schema
  services/       contracts.ts (typed service interfaces) · index.ts (single composition point) · mock/ implementations
  lib/            money (integer minor units), dates, formatting, finance/ (ledger, budget, goals, scenario engine)
  types/          domain.ts (entities) · api.ts (request/response contracts)
  data/           seeded demo household
```

* **API-ready boundaries.** Screens call hooks → TanStack Query → `services.*`. Every service method mirrors a planned
  `/api/v1` operation; replacing the mock layer with HTTP implementations happens in `src/services/index.ts` only.
* **Deterministic money.** All amounts are integer minor units with an ISO currency; unlike currencies are never added.
  Expected transfers never count as cash before their assumed arrival date. Calculations are pure functions with tests.
* **AI boundary.** The assistant never calculates. ArthoGyan computes the facts; the (mock) assistant only explains them.
  No vendor, model or key exists in browser code.

| Mock service (`src/services/mock`) | Future API operation |
| --- | --- |
| `household.getContext / updateHousehold` | `GET /api/v1/me`, `PATCH /api/v1/households/{id}` |
| `dashboard.getSummary` | `GET /api/v1/dashboard?period=` |
| `remittances.list/get/create/update/remove` | `GET/POST /api/v1/remittances`, `GET/PATCH/DELETE /api/v1/remittances/{id}` |
| `expenses.list/get/create/update/remove/markPaid` | `GET/POST /api/v1/expenses`, `GET/PATCH/DELETE /api/v1/expenses/{id}` |
| `budgets.get/save` | `GET/PUT /api/v1/budgets/{period}` |
| `goals.list/create/update/setArchived/remove/recordContribution` | `GET/POST /api/v1/goals`, `PATCH/DELETE /api/v1/goals/{id}` |
| `scenarios.list/save/remove` | `GET/POST /api/v1/scenarios` (preview stays client-side in Round 1) |
| `assistant.listConversations/sendMessage/deleteConversation` | `POST /api/v1/assistant/messages` |
| `reports.getSummary` | `GET /api/v1/reports/summary` |
| `settings.get/update/resetDemo/exportData` | user preferences and data export endpoints |

## Design system

* Light mode is the default; dark mode is a separately tuned palette. The choice is stored in `localStorage` and applied
  before first paint (no flash). Theme switches animate with the View Transitions API where available.
* Restrained palette: deep navy/blue identity, teal for positive, amber for caution, red only for genuine negatives.
  Status is never conveyed by colour alone (icon + text).
* Motion: page and card entrances, animated counters, chart animations, shared-layout indicators, dialog/sheet springs,
  micro-interactions. `prefers-reduced-motion` is respected.
* Accessibility: semantic headings and landmarks, labelled controls with associated errors, keyboard-operable menus,
  dialogs, segmented controls and sliders, visible focus, chart text alternatives.
* Responsive: sidebar → drawer + bottom tabs, tables → cards, bottom-sheet dialogs on phones; verified at 375 px with no
  horizontal overflow.

## Testing

`npm test` runs unit tests for currency parsing/formatting, ledger totals, expected-vs-received separation, the scenario
engine (timing, shortfall, horizon), goal progress and rounding, budget drafts, report reconciliation, CSV escaping and
assistant facts. Every route was also exercised in a browser in both themes and at phone, tablet and desktop widths.

## Known limitations (Round 1)

* No backend, database, real authentication, notifications channel or money movement — by design for this stage.
* The assistant is a curated mock; it is labelled as such everywhere.
* Exchange rates are illustrative sample values or user-entered; there is no live FX feed.
* Data lives in one browser’s `localStorage`; clearing site data or using another device starts from the seed.
* Pending product decisions (from the blueprint): AI provider, English/Bangla localisation, multi-currency households,
  FX provider, authentication and hosting.

## License

MIT — see [LICENSE](LICENSE).
