// Registry of every tool on oriz.in/money: groups for the sidebar, metadata for pages, sitemap and SEO.
import { TOOL_CONTENT } from './content';
import { FINANCE_TOOLS } from './finance/catalog';
import { EXTRA_RULES } from './finance/extra';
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
    description: 'Income tax for TY 2026-27, take-home pay, HRA, capital gains, gratuity and GST.',
  },
  {
    id: 'invest',
    title: 'Investing',
    description: 'SIP, step-up SIP, lumpsum, SWP, CAGR, XIRR, FIRE and goal planning.',
  },
  {
    id: 'savings',
    title: 'Savings schemes',
    description: 'FD, RD, PPF, EPF, NPS, Sukanya Samriddhi and NSC with current rates.',
  },
  { id: 'loans', title: 'Loans', description: 'Home, car and personal loan EMI with part prepayment.' },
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
  'gratuity',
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
  'home-loan-emi',
  'car-loan-emi',
  'personal-loan-emi',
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
