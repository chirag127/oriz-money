// Build-time glossary (written by hand, no AI in CI). Each term links to the calculator that uses it.
export interface GlossaryTerm {
  readonly term: string;
  readonly meaning: string;
  readonly tool?: string;
}

export const GLOSSARY: readonly GlossaryTerm[] = [
  {
    term: 'Annuity',
    meaning: 'A product you buy with a lump sum that pays you a fixed income, usually for life.',
    tool: 'nps',
  },
  {
    term: 'Basic pay',
    meaning: 'The fixed core of your salary. PF, gratuity and HRA are worked out from it.',
    tool: 'salary-in-hand',
  },
  {
    term: 'CAGR',
    meaning:
      'Compound annual growth rate: the steady yearly rate that turns a start value into an end value.',
    tool: 'cagr',
  },
  {
    term: 'Capital gain',
    meaning: 'The profit when you sell an asset for more than it cost you.',
    tool: 'capital-gains',
  },
  {
    term: 'Cess',
    meaning: 'An extra 4% health and education charge added on top of income tax and surcharge.',
    tool: 'income-tax',
  },
  {
    term: 'CTC',
    meaning: 'Cost to company: everything your employer spends on you, including employer PF and gratuity.',
    tool: 'salary-in-hand',
  },
  {
    term: 'EMI',
    meaning: 'Equated monthly instalment: the fixed monthly payment that repays a loan with interest.',
    tool: 'home-loan-emi',
  },
  {
    term: 'EPF',
    meaning: 'Employees’ Provident Fund: a retirement account funded by you and your employer.',
    tool: 'epf',
  },
  {
    term: 'EPS',
    meaning: 'Employees’ Pension Scheme: the part of the employer PF share (8.33%) that goes to a pension.',
    tool: 'epf',
  },
  {
    term: 'FIRE',
    meaning: 'Financial independence, retire early: having enough invested to pay your expenses for life.',
    tool: 'fire',
  },
  {
    term: 'Gratuity',
    meaning: 'A lump sum your employer pays when you leave after at least 5 years of service.',
    tool: 'gratuity',
  },
  {
    term: 'GST',
    meaning: 'Goods and Services Tax, charged on most goods and services at 5%, 18% or 40%.',
    tool: 'gst',
  },
  {
    term: 'HRA',
    meaning: 'House rent allowance. Part of it is tax-free in the old regime if you pay rent.',
    tool: 'hra',
  },
  {
    term: 'Inflation',
    meaning: 'The rise in prices over time, which makes the same money buy less later.',
    tool: 'inflation-goal',
  },
  {
    term: 'LTCG',
    meaning:
      'Long-term capital gain: a gain on an asset held longer than the set period (12 months for listed equity).',
    tool: 'capital-gains',
  },
  {
    term: 'Marginal relief',
    meaning: 'A cap that stops your tax from rising more than your income when you cross a threshold.',
    tool: 'income-tax',
  },
  { term: 'Net worth', meaning: 'What you own minus what you owe.', tool: 'net-worth' },
  {
    term: 'New regime',
    meaning: 'The default income tax regime with lower slab rates and almost no deductions.',
    tool: 'income-tax',
  },
  {
    term: 'NPS',
    meaning: 'National Pension System: a government-run retirement scheme invested in equity and debt.',
    tool: 'nps',
  },
  {
    term: 'NSC',
    meaning: 'National Savings Certificate: a 5-year Post Office deposit with a fixed rate.',
    tool: 'nsc',
  },
  {
    term: 'Old regime',
    meaning: 'The income tax regime with higher slab rates that allows deductions such as 80C, 80D and HRA.',
    tool: 'income-tax',
  },
  {
    term: 'PPF',
    meaning: 'Public Provident Fund: a 15-year government savings scheme with tax-free interest.',
    tool: 'ppf',
  },
  {
    term: 'Prepayment',
    meaning: 'Paying off part of a loan early, which cuts the interest you pay.',
    tool: 'home-loan-emi',
  },
  {
    term: 'Rebate',
    meaning:
      'A tax reduction that makes tax nil up to a set taxable income (Rs 12 lakh in the new regime for TY 2026-27).',
    tool: 'income-tax',
  },
  {
    term: 'SIP',
    meaning: 'Systematic investment plan: investing a fixed amount in a mutual fund every month.',
    tool: 'sip',
  },
  {
    term: 'SSY',
    meaning: 'Sukanya Samriddhi Yojana: a savings scheme for a girl child that matures after 21 years.',
    tool: 'ssy',
  },
  {
    term: 'Standard deduction',
    meaning: 'A flat amount taken off salary before tax: Rs 75,000 in the new regime, Rs 50,000 in the old.',
    tool: 'income-tax',
  },
  {
    term: 'STCG',
    meaning: 'Short-term capital gain: a gain on an asset sold before the long-term period.',
    tool: 'capital-gains',
  },
  {
    term: 'Surcharge',
    meaning: 'Extra tax on high incomes, above Rs 50 lakh, as a percentage of the income tax.',
    tool: 'income-tax',
  },
  {
    term: 'SWP',
    meaning: 'Systematic withdrawal plan: taking a fixed amount out of an investment every month.',
    tool: 'swp',
  },
  {
    term: 'Tax year',
    meaning: 'The 12 months from 1 April to 31 March that the Income-tax Act, 2025 uses for tax.',
    tool: 'income-tax',
  },
  {
    term: 'Volatility',
    meaning:
      'How much an investment’s value moves up and down. Higher volatility means a wider range of outcomes.',
    tool: 'wealth-projection',
  },
  {
    term: 'XIRR',
    meaning: 'The yearly return on money that went in and out on different dates, like SIP instalments.',
    tool: 'xirr',
  },
];
