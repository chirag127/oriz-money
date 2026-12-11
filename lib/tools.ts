// Registry of every tool on oriz.in/money: groups for the sidebar, metadata for pages, sitemap and SEO.
import { TOOL_CONTENT } from './content';
import { FINANCE_TOOLS } from './finance/catalog';
import { EXTRA_RULES } from './finance/extra';
import { PORTED_RULES } from './finance/ported';
import { INDIA_FINANCE_RULES, type RateSource } from './finance/rules';
import type { ToolSeoContent } from './seo';

export type MoneyGroupId = 'tax' | 'invest' | 'savings' | 'loans' | 'wealth' | 'learn';
export type ToolKind = 'calculator' | 'net-worth' | 'projection' | 'risk-profile' | 'glossary';

export interface MoneyGroup {
  readonly id: MoneyGroupId;
  readonly title: string;
  readonly description: string;
}

export interface MoneyTool {
  readonly slug: string;
  readonly name: string;
  readonly shortName: string;
  readonly group: MoneyGroupId;
  readonly kind: ToolKind;
  readonly description: string;
  readonly keywords: readonly string[];
  readonly formula: readonly string[];
  readonly sources: readonly RateSource[];
  readonly seo: ToolSeoContent;
}

export const MONEY_GROUPS: readonly MoneyGroup[] = [
  {
    id: 'tax',
    title: 'Tax and salary',
    description:
      'Income tax for TY 2026-27, take-home pay, TDS, HRA, capital gains, gratuity, leave encashment and GST.',
  },
  {
    id: 'invest',
    title: 'Investing',
    description: 'SIP, step-up SIP, lumpsum, SWP, CAGR, XIRR, FIRE and goal planning.',
  },
  {
    id: 'savings',
    title: 'Savings schemes',
    description:
      'FD, RD, PPF, EPF, NPS, Sukanya Samriddhi and NSC with current rates, compound interest and savings goals.',
  },
  {
    id: 'loans',
    title: 'Loans',
    description: 'Home, car and personal loan EMI, eligibility, offer comparison and prepayment savings.',
  },
  {
    id: 'wealth',
    title: 'Net worth and planning',
    description: 'A private net worth tracker, wealth ranges and a risk self-check.',
  },
  { id: 'learn', title: 'Learn', description: 'Plain-English meanings of money terms.' },
];

const GROUP_OF: Readonly<Record<string, MoneyGroupId>> = {
  'income-tax': 'tax',
  hra: 'tax',
  gratuity: 'tax',
  gst: 'tax',
  sip: 'invest',
  'step-up-sip': 'invest',
  lumpsum: 'invest',
  swp: 'invest',
  cagr: 'invest',
  xirr: 'invest',
  'inflation-goal': 'invest',
  fd: 'savings',
  rd: 'savings',
  ppf: 'savings',
  epf: 'savings',
  nps: 'savings',
  ssy: 'savings',
  'home-loan-emi': 'loans',
  'car-loan-emi': 'loans',
  'personal-loan-emi': 'loans',
};

const SHORT_NAMES: Readonly<Record<string, string>> = {
  'income-tax': 'Income tax',
  hra: 'HRA',
  gratuity: 'Gratuity',
  gst: 'GST',
  sip: 'SIP',
  'step-up-sip': 'Step-up SIP',
  lumpsum: 'Lumpsum',
  swp: 'SWP',
  cagr: 'CAGR',
  xirr: 'XIRR',
  'inflation-goal': 'Goal planner',
  fd: 'FD',
  rd: 'RD',
  ppf: 'PPF',
  epf: 'EPF',
  nps: 'NPS',
  ssy: 'Sukanya Samriddhi',
  'home-loan-emi': 'Home loan EMI',
  'car-loan-emi': 'Car loan EMI',
  'personal-loan-emi': 'Personal loan EMI',
};

function content(slug: string): ToolSeoContent {
  const c = TOOL_CONTENT[slug];
  if (!c) throw new Error(`Missing help text for tool "${slug}" in lib/content.ts`);
  return c;
}

const PORTED: MoneyTool[] = FINANCE_TOOLS.map((t) => {
  const group = GROUP_OF[t.slug];
  const shortName = SHORT_NAMES[t.slug];
  if (!group || !shortName) throw new Error(`No group or short name for ported tool "${t.slug}"`);
  return {
    slug: t.slug,
    name: t.name,
    shortName,
    group,
    kind: 'calculator',
    description: t.description,
    keywords: t.keywords,
    formula: t.formula,
    sources: t.sources,
    seo: content(t.slug),
  };
});

function extra(
  slug: string,
  name: string,
  shortName: string,
  group: MoneyGroupId,
  kind: ToolKind,
  description: string,
  keywords: readonly string[],
  formula: readonly string[] = [],
  sources: readonly RateSource[] = [],
): MoneyTool {
  return { slug, name, shortName, group, kind, description, keywords, formula, sources, seo: content(slug) };
}

const ADDED: MoneyTool[] = [
  extra(
    'salary-in-hand',
    'Salary in-hand calculator',
    'Salary in-hand',
    'tax',
    'calculator',
    'Turn yearly CTC into monthly take-home pay after PF, gratuity, professional tax and income tax.',
    ['ctc to in-hand', 'take home salary', 'salary calculator', 'net salary'],
    [
      'Gross salary = CTC - employer PF - gratuity.',
      'In-hand = gross salary - your PF - professional tax - income tax (TY 2026-27 slabs).',
    ],
    [INDIA_FINANCE_RULES.incomeTax.source],
  ),
  extra(
    'capital-gains',
    'Capital gains tax calculator',
    'Capital gains',
    'tax',
    'calculator',
    'Tax on selling shares, mutual funds, gold or property: short-term or long-term, exemption and cess.',
    ['capital gains', 'ltcg', 'stcg', 'tax on shares', 'mutual fund tax'],
    [
      'Gain = sale value - cost.',
      'Listed equity: 20% if held 12 months or less; 12.5% above Rs 1,25,000 a year if held longer.',
      'Other assets: 12.5% without indexation if held more than 24 months, otherwise your slab rate.',
    ],
    [EXTRA_RULES.capitalGains.source],
  ),
  extra(
    'fire',
    'FIRE calculator',
    'FIRE',
    'invest',
    'calculator',
    'The age at which your investments could pay for your expenses: financial independence, retire early.',
    ['fire', 'financial independence', 'retire early', 'retirement corpus'],
    [
      'FIRE number = yearly expenses / safe withdrawal rate.',
      'Each month the corpus grows by the return and the monthly investment, until it beats the inflated FIRE number.',
    ],
  ),
  extra(
    'nsc',
    'NSC calculator',
    'NSC',
    'savings',
    'calculator',
    'Maturity value of a National Savings Certificate after 5 years, at the current Post Office rate.',
    ['nsc', 'national savings certificate', 'post office'],
    ['Interest compounds once a year: value = deposit x (1 + rate)^5.'],
    [EXTRA_RULES.nsc.source],
  ),
  extra(
    'tds',
    'TDS on salary calculator',
    'TDS on salary',
    'tax',
    'calculator',
    'Monthly TDS your employer deducts from salary for the rest of the year, in the new or old regime.',
    ['tds on salary', 'monthly tds', 'tax deducted at source', 'salary tds'],
    [
      'Tax for the year = income tax on the yearly salary (TY 2026-27 slabs, standard deduction, rebate, cess).',
      'Monthly TDS = (tax for the year - TDS already deducted) / salary months left.',
    ],
    [INDIA_FINANCE_RULES.incomeTax.source],
  ),
  extra(
    'leave-encashment',
    'Leave encashment tax calculator',
    'Leave encashment',
    'tax',
    'calculator',
    'Tax-free and taxable part of leave encashment paid when you retire or leave a job.',
    ['leave encashment', 'earned leave', '10(10AA)', 'leave salary exemption'],
    [
      'Government employees: fully tax-free at retirement.',
      'Others: the smallest of the amount received, unused leave (at most 30 days a year) x average salary, 10 months of average salary and Rs 25,00,000.',
    ],
    [PORTED_RULES.leaveEncashment.source],
  ),
  extra(
    'compound-interest',
    'Compound interest calculator',
    'Compound interest',
    'savings',
    'calculator',
    'Growth of a one-time deposit with interest added yearly, half-yearly, quarterly, monthly or daily.',
    ['compound interest', 'compounding', 'interest calculator', 'effective yield'],
    [
      'Value = P x (1 + r / n)^(n x t), where n is how often interest is added each year.',
      'Effective yearly yield = (1 + r / n)^n - 1.',
    ],
  ),
  extra(
    'savings-goal',
    'Savings goal calculator',
    'Savings goal',
    'savings',
    'calculator',
    'How many months it takes to save a target amount from what you have and a fixed monthly saving.',
    ['savings goal', 'how long to save', 'monthly savings', 'emergency fund'],
    ['Each month: balance = balance x (1 + yearly rate / 12) + monthly saving, until it reaches the target.'],
  ),
  extra(
    'loan-eligibility',
    'Loan eligibility calculator (FOIR)',
    'Loan eligibility',
    'loans',
    'calculator',
    'The largest loan your income supports under a FOIR limit, and the RBI loan-to-value cap for a home loan.',
    ['loan eligibility', 'foir', 'home loan eligibility', 'ltv', 'how much loan can i get'],
    [
      'Largest EMI = net monthly income x FOIR - EMIs you already pay.',
      'Loan from income = largest EMI x (1 - (1 + r)^-n) / r.',
      'Home loan: also at most 90%, 80% or 75% of the property value, by loan size (RBI).',
    ],
    [PORTED_RULES.housingLtv.source],
  ),
  extra(
    'loan-comparison',
    'Loan comparison calculator',
    'Loan comparison',
    'loans',
    'calculator',
    'Compare two loan offers side by side: EMI, total interest, fees and the full cost.',
    ['compare loans', 'loan comparison', 'home loan offers', 'balance transfer'],
    ['Total cost of each loan = all interest over the tenure + processing fee and charges.'],
  ),
  extra(
    'prepayment-impact',
    'Loan prepayment calculator',
    'Prepayment impact',
    'loans',
    'calculator',
    'Interest saved by a one-time or yearly prepayment, keeping the EMI or keeping the end date.',
    ['loan prepayment', 'part payment', 'foreclosure', 'reduce emi or tenure'],
    [
      'Each month, interest = balance x r and principal = EMI - interest.',
      'After a prepayment, either keep the EMI and end sooner, or keep the end date and work out a new, lower EMI.',
    ],
    [PORTED_RULES.prepayment.source],
  ),
  extra(
    'net-worth',
    'Net worth tracker',
    'Net worth',
    'wealth',
    'net-worth',
    'Track stocks, funds, gold, deposits, PPF, EPF and loans in one private list that stays in your browser.',
    ['net worth', 'portfolio tracker', 'asset allocation', 'wealth tracker'],
    ['Net worth = current value of all assets - outstanding loans.'],
  ),
  extra(
    'wealth-projection',
    'Wealth projection with ranges',
    'Wealth projection',
    'wealth',
    'projection',
    'Project a lumpsum plus monthly investment with a steady case and a Monte Carlo range of outcomes.',
    ['monte carlo', 'wealth projection', 'investment growth', 'retirement planning'],
    [
      'Steady case: lumpsum x (1 + r)^t plus the SIP future value.',
      'Range: 1,000 yearly paths with returns drawn from a normal distribution (fixed seed).',
    ],
  ),
  extra(
    'risk-profile',
    'Risk profile self-check',
    'Risk profile',
    'wealth',
    'risk-profile',
    'Ten questions that score how much investment risk you can take, from conservative to aggressive.',
    ['risk profile', 'risk tolerance', 'risk appetite', 'investor profile'],
    ['Score = the average of the answer scores (0 to 100).'],
  ),
  extra(
    'glossary',
    'Money glossary',
    'Glossary',
    'learn',
    'glossary',
    'Plain-English meanings of Indian tax, investing and loan terms, linked to the calculators.',
    ['glossary', 'finance terms', 'tax terms', 'meaning'],
  ),
];

const ORDER: readonly string[] = [
  'income-tax',
  'salary-in-hand',
  'hra',
  'capital-gains',
  'tds',
  'gratuity',
  'leave-encashment',
  'gst',
  'sip',
  'step-up-sip',
  'lumpsum',
  'swp',
  'cagr',
  'xirr',
  'fire',
  'inflation-goal',
  'fd',
  'rd',
  'ppf',
  'epf',
  'nps',
  'ssy',
  'nsc',
  'compound-interest',
  'savings-goal',
  'home-loan-emi',
  'car-loan-emi',
  'personal-loan-emi',
  'loan-eligibility',
  'loan-comparison',
  'prepayment-impact',
  'net-worth',
  'wealth-projection',
  'risk-profile',
  'glossary',
];

const BY_SLUG = new Map([...PORTED, ...ADDED].map((t) => [t.slug, t]));

export const MONEY_TOOLS: readonly MoneyTool[] = ORDER.map((slug) => {
  const tool = BY_SLUG.get(slug);
  if (!tool) throw new Error(`Tool "${slug}" is in ORDER but not defined`);
  return tool;
});

export function getMoneyTool(slug: string): MoneyTool {
  const tool = BY_SLUG.get(slug);
  if (!tool) throw new Error(`Unknown tool "${slug}"`);
  return tool;
}

/** Sidebar and page link without the /money base path (next/link adds it). */
export function toolHref(slug: string): string {
  return `/${slug}/`;
}
