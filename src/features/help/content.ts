import type { LucideIcon } from 'lucide-react';
import {
  CircleHelp,
  ClipboardList,
  Compass,
  Eye,
  FileText,
  FlaskConical,
  LayoutDashboard,
  LogIn,
  Receipt,
  Rocket,
  Send,
  Settings,
  Sparkles,
  Target,
} from 'lucide-react';

/**
 * Single source of help content. The User Guide page, the homepage and the
 * "How does this work?" hints inside each screen all read from here, so the
 * instructions always describe the same labels the interface shows.
 */

export type HelpTopicId =
  | 'start'
  | 'account'
  | 'navigation'
  | 'dashboard'
  | 'money'
  | 'bills'
  | 'plan'
  | 'whatif'
  | 'goals'
  | 'assistant'
  | 'reports'
  | 'family'
  | 'settings';

export interface HelpTopic {
  id: HelpTopicId;
  title: string;
  icon: LucideIcon;
  /** Where the feature lives in the app, if it is a screen. */
  route?: string;
  routeLabel?: string;
  what: string;
  why: string;
  where: string;
  steps: string[];
  result: string;
  tips?: string[];
  /** Short version shown in the in-page "How does this work?" hint. */
  quick: string[];
}

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: 'start',
    title: 'Getting started',
    icon: Rocket,
    route: '/dashboard',
    routeLabel: 'Open my dashboard',
    what: 'ArthoGyan helps a family that receives money from abroad keep track of money coming in, bills going out and savings — and check what happens if the money arrives late or is smaller than usual.',
    why: 'When money from abroad is late, rent, school fees and other bills are still due on time. ArthoGyan shows you early which bills could be a problem, so you can plan instead of worry.',
    where: 'Start from the Home page and press “Get started”. You will see the Dashboard of a sample family (the Rahman family in Mirpur, Dhaka).',
    steps: [
      'On the Home page, press the blue “Get started” button.',
      'You arrive on the Dashboard. The top card shows how much money the family has right now.',
      'Read the short sentence at the top of the Dashboard — it explains the family’s situation in plain words.',
      'Use the “What do you want to do?” buttons to record money, add a bill or check a “what if”.',
      'Whenever you are unsure, press “Help” at the top of the screen or “How does this work?” on any page.',
    ],
    result: 'You can see the family’s money, upcoming bills and any money still coming from abroad on one screen.',
    tips: [
      'Everything you see is sample data. You can change anything — nothing is real money.',
      'To start again with the original sample family, open Settings and press “Reset demo data”.',
    ],
    quick: ['Press “Get started” on the Home page.', 'Read the Dashboard summary at the top.', 'Use the big buttons to do a task.'],
  },
  {
    id: 'account',
    title: 'Creating an account and signing in',
    icon: LogIn,
    route: '/login',
    routeLabel: 'Open the sign-in page',
    what: 'In this first version (Hackathon Round 1) there are no personal accounts yet. Everyone uses the same sample family so the app can be tried safely.',
    why: 'Real accounts need a secure server. That will come in a later version. Until then, no password or personal information is ever asked for or stored.',
    where: 'Press “Sign in” at the top of the Home page.',
    steps: [
      'Press “Sign in” on the Home page.',
      'Press “Open the demo family”. You do not need an email or password.',
      'If you want to start again from the original sample data, tick “Start from fresh sample data” first.',
      'To leave, open the menu with your initials (top right) and choose “Exit demo”, or press “Home”.',
    ],
    result: 'You are inside the app as Salma Rahman, the person who manages the family’s money.',
    tips: ['Creating an account will be possible in a later version. Nothing you enter now is sent anywhere — it stays in this browser.'],
    quick: ['No account is needed in this version.', 'Press “Sign in”, then “Open the demo family”.'],
  },
  {
    id: 'navigation',
    title: 'Moving around the app',
    icon: Compass,
    what: 'How to find each page, go back, and return to the Home page.',
    why: 'Knowing where you are makes the app feel calm and predictable.',
    where: 'On a computer, the menu is on the left side. On a phone, the main pages are in the bar at the bottom and everything else is under “More”.',
    steps: [
      'The name of the page you are on is shown at the top of the screen, after “Home ›”.',
      'Press “Home” (house icon, top left) at any time to go back to the public Home page.',
      'Press “Dashboard” in the menu to go back to the family’s summary.',
      'On a phone, press “More” at the bottom right to see every page, including Settings and Help.',
      'Press the blue “+ New” button (top right) from any page to add money, a bill or a goal quickly.',
      'Use your phone’s or browser’s Back button to return to the previous page.',
    ],
    result: 'You can always see where you are and reach any page in one or two taps.',
    quick: ['“Home” goes to the Home page.', '“Dashboard” is the family summary.', 'On phones, “More” shows every page.'],
  },
  {
    id: 'dashboard',
    title: 'Understanding the Dashboard',
    icon: LayoutDashboard,
    route: '/dashboard',
    routeLabel: 'Open the Dashboard',
    what: 'The Dashboard is the family’s money summary: money available now, money received this month, money still coming, bills paid and bills due soon.',
    why: 'It answers “Where do we stand today?” in a few seconds.',
    where: 'Press “Dashboard” in the menu (or “Get started” on the Home page).',
    steps: [
      'Read the sentence at the top — it tells you the most important facts in plain words.',
      'The dark blue card “Money available now” is money the family actually has today. Money that has not arrived yet is not included.',
      '“Received this month” shows money that arrived. The blue “still coming” amount is money expected but not yet received.',
      '“Bills due soon” lists bills not paid yet. When you pay one, press its “✓ Paid” button.',
      '“Money still coming” shows transfers that have not arrived yet, with their expected date.',
      'The chart shows money in and money out for each month.',
    ],
    result: 'You know how much money is available, what is still coming and which bills are due next.',
    tips: ['If a transfer is “Delayed”, it is shown in amber and is not counted as money you have.'],
    quick: ['Top card = money you have now.', '“Still coming” money is not counted until it arrives.', 'Press “✓ Paid” when you pay a bill.'],
  },
  {
    id: 'money',
    title: 'Recording money from abroad',
    icon: Send,
    route: '/remittances',
    routeLabel: 'Open Money from abroad',
    what: 'A list of every transfer sent to the family from abroad (remittances): who sent it, how much, when, and whether it has arrived.',
    why: 'Keeping money that has arrived separate from money that is only expected avoids spending money you do not have yet.',
    where: 'Press “Money from abroad” in the menu, or “+ New” → “Add money from abroad”.',
    steps: [
      'Press “Add money from abroad”.',
      'Step 1 — choose what happened: “Received” (it has arrived), “Expected” (not yet), “Delayed” (late) or “Cancelled”.',
      'Step 2 — enter who sent it and from which country.',
      'Step 3 — enter the amount sent (for example 2250 dirham) and, if it has arrived, the amount you received in taka.',
      'Fee and exchange rate are optional — open “Fee and exchange rate” only if you know them. ArthoGyan can calculate the taka amount for you.',
      'Step 4 — enter the dates, then press “Save transfer”.',
    ],
    result: 'A green message confirms the transfer was saved. It appears at the top of the list, and the Dashboard totals update straight away.',
    tips: [
      'Press any transfer in the list to see all its details.',
      'To change or delete a transfer, press the “⋯” button on its row. You will be asked to confirm before anything is deleted.',
      'Use the search box and the status buttons (All, Received, Expected, Delayed) to find a transfer quickly.',
    ],
    quick: ['Press “Add money from abroad”.', 'Choose Received, Expected or Delayed.', 'Enter who, how much and when, then Save.'],
  },
  {
    id: 'bills',
    title: 'Adding bills and expenses',
    icon: Receipt,
    route: '/expenses',
    routeLabel: 'Open Bills & expenses',
    what: 'Every bill and purchase: rent, groceries, electricity, school fees, medicine, loan instalments and more.',
    why: 'Bills that are not paid yet are “planned” — ArthoGyan uses them to warn you before money runs short.',
    where: 'Press “Bills & expenses” in the menu, or “+ New” → “Add a bill or expense”.',
    steps: [
      'Press “Add a bill or expense”.',
      'Write a short name, for example “House rent”.',
      'Choose a category (Housing, Groceries, Education…) and enter the amount in taka.',
      'Choose “Not paid yet” or “Already paid”. If paid, enter the date it was paid.',
      'If it repeats every month (like rent), tick “This repeats regularly”.',
      'Press “Save”.',
    ],
    result: 'The bill appears in the list. Unpaid bills also appear in “Bills due soon” on the Dashboard.',
    tips: [
      'When you pay a bill, press “Mark paid” on its row. A message lets you undo it if you pressed by mistake.',
      'Use the month, category and status filters to find a bill.',
    ],
    quick: ['Press “Add a bill or expense”.', 'Enter name, category, amount and due date.', 'Choose paid or not paid, then Save.'],
  },
  {
    id: 'plan',
    title: 'Making a monthly plan',
    icon: ClipboardList,
    route: '/budget',
    routeLabel: 'Open Monthly plan',
    what: 'A simple plan for one month: how much money you expect, and how much goes to essentials, other spending and savings.',
    why: 'A plan helps you see early if planned spending is more than the money expected.',
    where: 'Press “Monthly plan” in the menu.',
    steps: [
      'Choose the month with the arrows at the top.',
      'Enter the income you plan around (or press “Use recorded” to fill it from your records).',
      'Enter amounts for Essential expenses, Flexible spending and Savings. The totals update as you type.',
      'If you plan more than your income, an amber warning appears. ArthoGyan never changes your numbers by itself.',
      'Press “Save plan”.',
    ],
    result: 'A green message confirms the plan is saved. The bars show how much of each part is already paid or still due.',
    tips: ['“Projected” means what is left at the end of the month if the expected money arrives and all bills are paid.'],
    quick: ['Pick the month.', 'Enter income and the three amounts.', 'Watch for the warning, then Save plan.'],
  },
  {
    id: 'whatif',
    title: 'Checking “what if the money is late?”',
    icon: FlaskConical,
    route: '/simulator',
    routeLabel: 'Open What-if check',
    what: 'The What-if check shows what would happen to your bills and savings if the next transfer arrives late, is smaller, or costs more to send.',
    why: 'You can find out before it happens which bills could be paid on time and how much money might be missing for a few days.',
    where: 'Press “What-if check” in the menu, or “Check what if” on the Dashboard.',
    steps: [
      'Choose the transfer you want to test (usually the next one).',
      'Press one of the ready-made situations, for example “2 weeks late” or “25% smaller”. Or move the sliders yourself.',
      'Read the coloured box at the top: green means every bill is still covered; amber means money would run short for a while.',
      'Look at “Normal plan vs What if” to compare the two situations side by side.',
      'Read “What changes, in plain language” for a simple explanation.',
      'To keep this situation, write a name and press “Save scenario”. Tick two saved situations to compare them.',
    ],
    result: 'You know which bills come before the money arrives, how big the gap could be, and what happens to savings.',
    tips: [
      'Nothing here changes your real records — it is only a test.',
      'Press “Reset” to go back to the normal plan.',
      'Fee and exchange rate are under “More options” if you want to change them.',
    ],
    quick: ['Pick a situation such as “2 weeks late”.', 'Green box = all bills covered; amber = money runs short.', 'Nothing you try here changes your records.'],
  },
  {
    id: 'goals',
    title: 'Saving for a goal',
    icon: Target,
    route: '/goals',
    routeLabel: 'Open Savings goals',
    what: 'A savings goal is something you are saving for, such as an emergency fund, Eid expenses or college admission.',
    why: 'ArthoGyan tells you if your monthly savings are enough to reach the goal by its date.',
    where: 'Press “Savings goals” in the menu, or “+ New” → “Create a savings goal”.',
    steps: [
      'Press “New goal”.',
      'Enter the goal name, the target amount and the date you want to reach it.',
      'Enter how much is already saved and how much you plan to save each month.',
      'The box below the form tells you straight away if the plan is enough.',
      'Press “Create goal”.',
      'When you put money aside, press “Add” on the goal to record it.',
    ],
    result: 'The goal shows a circle with the percentage saved. If a goal falls short, it shows two simple choices: save more each month or move the date.',
    tips: ['ArthoGyan does not keep your money. It only records what you have saved somewhere else.'],
    quick: ['Press “New goal”.', 'Enter target, date and monthly saving.', 'Press “Add” whenever you save money.'],
  },
  {
    id: 'assistant',
    title: 'Asking the assistant',
    icon: Sparkles,
    route: '/assistant',
    routeLabel: 'Open Ask the assistant',
    what: 'The assistant answers questions about your family’s money in simple words, for example “Can we pay all bills in the next 30 days?”.',
    why: 'It explains the numbers ArthoGyan has already calculated, so you do not have to work them out.',
    where: 'Press “Ask the assistant” in the menu.',
    steps: [
      'The first time, read the short note and tick “I understand”, then press “Start using the assistant”.',
      'Press one of the example questions, or type your own question at the bottom and press Enter.',
      'Read the answer. It shows facts from your records, suggestions, and anything it could not know.',
      'On the right, “Context shared” lets you choose which information the assistant may use.',
    ],
    result: 'You get a clear answer with the facts it used. Your records are never changed by the assistant.',
    tips: [
      'In this version the assistant is a demo with prepared answers — no real AI service is connected.',
      'Suggestions are only ideas. You always decide.',
    ],
    quick: ['Agree to the short note the first time.', 'Press an example question or type your own.', 'Answers never change your records.'],
  },
  {
    id: 'reports',
    title: 'Reading reports',
    icon: FileText,
    route: '/reports',
    routeLabel: 'Open Reports',
    what: 'Reports show money in and out over 3, 6 or 12 months, spending by category, the history of transfers and savings progress.',
    why: 'Useful to understand patterns, or to share a summary with family.',
    where: 'Press “Reports” in the menu.',
    steps: [
      'Choose 3 months, 6 months or 12 months at the top.',
      'Read the “Summary” — it explains the period in a few sentences.',
      'Look at the chart and the category list to see where money went.',
      'Press “Export CSV” to save a file you can open in Excel, or “Print” to print the report.',
    ],
    result: 'You have a clear picture of the chosen period, on screen, on paper or in a spreadsheet file.',
    quick: ['Choose the period.', 'Read the Summary first.', '“Export CSV” or “Print” to keep a copy.'],
  },
  {
    id: 'family',
    title: 'The view for family abroad',
    icon: Eye,
    route: '/sender-view',
    routeLabel: 'Open Family abroad view',
    what: 'A simple page showing what a family member working abroad would see: the bills coming up around their next transfer.',
    why: 'It helps the person sending money understand what the family needs and what happens if they send later or less.',
    where: 'Press “Family abroad view” in the menu.',
    steps: [
      'If more than one person sends money, choose their name at the top.',
      'Read how much the family needs in the next 30 days.',
      'See which bills fall before and after their money arrives.',
      'Under “If you send differently”, try “1 week late” or “75%” to see the effect.',
    ],
    result: 'The sender sees the household’s needs without seeing every detail of its spending.',
    tips: ['This is a preview. Sharing with family abroad will be possible when real accounts arrive.'],
    quick: ['Choose the sender.', 'See bills before and after their transfer.', 'Try sending later or less.'],
  },
  {
    id: 'settings',
    title: 'Using Settings',
    icon: Settings,
    route: '/settings',
    routeLabel: 'Open Settings',
    what: 'Settings let you change how the app looks and behaves: text size, light or dark colours, number and date format, notifications and the assistant.',
    why: 'Make the app comfortable to read and use.',
    where: 'Press “Settings” in the menu, or open the menu with your initials (top right) → Settings.',
    steps: [
      'Text size: choose “Large” if the text is hard to read.',
      'Theme: choose Light or Dark.',
      'Number grouping: “Lakh” shows ৳1,23,456 like in Bangladesh; “International” shows ৳123,456.',
      'Alerts: turn reminders for bills, money from abroad and goals on or off.',
      'Privacy & data: download a copy of the data, or press “Reset demo data” to start again.',
    ],
    result: 'Changes are saved automatically and used on every page.',
    quick: ['Choose “Large” text if needed.', 'Pick Light or Dark.', '“Reset demo data” starts again.'],
  },
];

export const helpTopic = (id: HelpTopicId) => HELP_TOPICS.find((t) => t.id === id)!;

export interface FaqItem {
  q: string;
  a: string;
}

export const FAQ: FaqItem[] = [
  { q: 'Is this real money? Can I send or receive money here?', a: 'No. ArthoGyan only helps you plan. It does not hold, send or receive money and is not connected to any bank, bKash or exchange house.' },
  { q: 'Do I need to create an account?', a: 'Not in this version. Everyone uses a sample family. Real accounts will come in a later version, and no password is asked for now.' },
  { q: 'Where is my data saved?', a: 'Only in this browser on this device. Nothing is sent to a server. If you clear your browser data, the sample family starts again.' },
  { q: 'Why is a transfer not counted in “Money available now”?', a: 'Because it has not arrived yet. Money marked “Expected” or “Delayed” is shown separately until you mark it “Received”.' },
  { q: 'What does “shortfall” mean?', a: 'It is how much money would be missing for a while — for example if rent is due before the transfer arrives.' },
  { q: 'Is the exchange rate real?', a: 'No. Rates in the demo are sample (illustrative) values. You can type the rate you actually got.' },
  { q: 'Is the assistant real AI?', a: 'In this version it is a demo with prepared answers. It only explains numbers ArthoGyan has already calculated and never changes your records.' },
  { q: 'I made a mistake. How do I undo it?', a: 'You can edit or delete any transfer, bill or goal with the “⋯” button on its row. After marking a bill paid, press “Undo” in the message. To start completely fresh, use Settings → Reset demo data.' },
  { q: 'The text is too small. Can I make it bigger?', a: 'Yes. Go to Settings → Display & text size → Text size, and choose “Large”. On a phone you can also press “More” → “Make text larger”.' },
  { q: 'Can I use it on my phone?', a: 'Yes. The main pages are in the bar at the bottom of the screen. Press “More” to see everything else.' },
];

export interface ProblemItem {
  problem: string;
  solution: string;
}

export const PROBLEMS: ProblemItem[] = [
  { problem: 'I cannot find a page.', solution: 'On a computer, look at the menu on the left. On a phone, press “More” at the bottom right. Every page is listed there.' },
  { problem: 'I want to go back to the Home page.', solution: 'Press “Home” with the house icon at the top left of any screen.' },
  { problem: 'The Save button does nothing.', solution: 'Look for a red message under a box in the form — it tells you what is missing, for example the amount or the date.' },
  { problem: 'My numbers look wrong after testing.', solution: 'What-if checks never change your records. If you changed records by mistake, edit them, or use Settings → Reset demo data to start again.' },
  { problem: 'The assistant does not answer.', solution: 'Make sure you ticked “I understand” the first time. If it shows “No response”, press “Retry”. If it keeps failing, check Settings → Assistant and turn off “Simulate an unavailable provider”.' },
  { problem: 'A page shows an error.', solution: 'Press “Reload”. Your data is kept. If the problem continues, use Settings → Reset demo data.' },
  { problem: 'The screen is too bright or too dark.', solution: 'Press the sun or moon button at the top, or choose Light or Dark in Settings.' },
];

export type GlossaryKey = 'expected' | 'delayed' | 'received' | 'shortfall' | 'projected' | 'rate' | 'fee' | 'obligation' | 'scenario' | 'baseline';

export const GLOSSARY: Record<GlossaryKey, { term: string; text: string }> = {
  received: { term: 'Received', text: 'The money has arrived. It is counted in the money you have.' },
  expected: { term: 'Expected', text: 'Money that should come but has not arrived yet. It is not counted as money you have.' },
  delayed: { term: 'Delayed', text: 'Money that is later than first expected. It is not counted until it arrives.' },
  shortfall: { term: 'Shortfall', text: 'How much money would be missing for a while — for example when a bill is due before the transfer arrives.' },
  projected: { term: 'Projected', text: 'What we expect at the end of the month if the expected money arrives and all bills are paid.' },
  rate: { term: 'Exchange rate', text: 'How many taka you get for 1 unit of foreign money, for example 32.80 taka for 1 dirham. Demo rates are samples, not live prices.' },
  fee: { term: 'Transfer fee', text: 'The charge for sending money, taken before the money is converted to taka.' },
  obligation: { term: 'Bill due', text: 'A bill or payment that is planned but not paid yet, such as rent or school fees.' },
  scenario: { term: 'What if', text: 'A test situation, for example “the money comes 2 weeks late”. It never changes your real records.' },
  baseline: { term: 'Normal plan', text: 'What happens if the transfer arrives on its expected date with the usual amount.' },
};

export const HELP_ICON = CircleHelp;
