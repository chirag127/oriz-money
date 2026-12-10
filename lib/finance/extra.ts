// Calculators added in oriz-money on top of the engine ported from oriz-in (calculators.ts):
// NSC, capital gains, salary in-hand and FIRE. Pure TypeScript, unit tested in tests/unit/extra.test.ts.
import Decimal from 'decimal.js';
import { type CalcOutput, type CalculatorConfig, check, num } from './calculators';
import { formatINR, formatPercent } from './format';
import { calculateIncomeTax } from './formulas';
import type { RateSource } from './rules';

const inr = (n: number): string => formatINR(n);
const pct = (n: number): string => formatPercent(n);

export const EXTRA_RULES = {
  nsc: {
    rate: 7.7,
    years: 5,
    source: {
      label: 'Department of Posts: small savings rates from 1 Oct 2026 (unchanged for Q3 FY 2026-27)',
      url: 'https://utilities.cept.gov.in/dop/pdfbind.ashx?id=15533',
      checkedOn: '2026-12-11',
      validFrom: '2026-10-01',
      validTo: '2026-12-31',
    } satisfies RateSource,
  },
  capitalGains: {
    equityShortRate: 20,
    equityLongRate: 12.5,
    equityLongExemption: 125_000,
    equityLongMonths: 12,
    otherLongRate: 12.5,
    otherLongMonths: 24,
    cessRate: 4,
    source: {
      label: 'Income Tax Department: tax on sale of shares and capital gains (rates from 23 Jul 2024)',
      url: 'https://www.incometaxindia.gov.in/en/sale-of-shares',
      checkedOn: '2026-12-11',
      validFrom: '2024-07-23',
      validTo: null,
    } satisfies RateSource,
  },
  salary: {
    pfRate: 12,
    pfWageCeilingMonthly: 15_000,
    gratuityRate: 4.81,
  },
} as const;

// ---------------------------------------------------------------------------
// NSC
// ---------------------------------------------------------------------------

export interface NscResult {
  readonly maturityAmount: number;
  readonly totalInterest: number;
  readonly schedule: readonly { year: number; interest: number; closing: number }[];
}

/** National Savings Certificate: interest compounds yearly and is paid at maturity after 5 years. */
export function calculateNsc(
  deposit: number,
  annualRate: number,
  years: number = EXTRA_RULES.nsc.years,
): NscResult {
  const r = new Decimal(annualRate).div(100);
  let balance = new Decimal(Math.max(0, deposit));
  const schedule: { year: number; interest: number; closing: number }[] = [];
  for (let year = 1; year <= years; year++) {
    const interest = balance.times(r);
    balance = balance.plus(interest);
    schedule.push({
      year,
      interest: interest.toDecimalPlaces(0).toNumber(),
      closing: balance.toDecimalPlaces(0).toNumber(),
    });
  }
  const maturityAmount = balance.toDecimalPlaces(0).toNumber();
  return { maturityAmount, totalInterest: maturityAmount - Math.round(Math.max(0, deposit)), schedule };
}

// ---------------------------------------------------------------------------
// Capital gains
// ---------------------------------------------------------------------------

export type CapitalAsset = 'equity' | 'other' | 'debt-mf';

export interface CapitalGainsInput {
  readonly asset: CapitalAsset;
  readonly cost: number;
  readonly sale: number;
  readonly monthsHeld: number;
  /** Your slab rate in percent, used for gains taxed at slab rates. */
  readonly slabRate: number;
  /** Equity LTCG exemption already used this tax year by other sales. */
  readonly exemptionUsed?: number;
}

export interface CapitalGainsResult {
  readonly gain: number;
  readonly term: 'short' | 'long';
  readonly rateLabel: string;
  readonly exemption: number;
  readonly taxableGain: number;
  readonly tax: number;
  readonly cess: number;
  readonly totalTax: number;
  readonly netProceeds: number;
}

export function calculateCapitalGains(input: CapitalGainsInput): CapitalGainsResult {
  const R = EXTRA_RULES.capitalGains;
  const gain = new Decimal(input.sale).minus(input.cost);
  let term: 'short' | 'long' = 'short';
  let rate = input.slabRate;
  let rateLabel = `${input.slabRate}% (your slab rate)`;
  let exemption = new Decimal(0);

  if (input.asset === 'equity') {
    if (input.monthsHeld > R.equityLongMonths) {
      term = 'long';
      rate = R.equityLongRate;
      rateLabel = `${R.equityLongRate}% (long-term listed equity)`;
      const left = Math.max(0, R.equityLongExemption - Math.max(0, input.exemptionUsed ?? 0));
      exemption = Decimal.min(Decimal.max(gain, 0), left);
    } else {
      rate = R.equityShortRate;
      rateLabel = `${R.equityShortRate}% (short-term listed equity)`;
    }
  } else if (input.asset === 'other' && input.monthsHeld > R.otherLongMonths) {
    term = 'long';
    rate = R.otherLongRate;
    rateLabel = `${R.otherLongRate}% without indexation (long-term)`;
  } else if (input.asset === 'debt-mf') {
    rateLabel = `${input.slabRate}% (debt fund bought on or after 1 Apr 2023 is always taxed at slab rates)`;
  }

  const taxableGain = Decimal.max(0, gain.minus(exemption));
  const tax = taxableGain.times(rate).div(100);
  const cess = tax.times(R.cessRate).div(100);
  const totalTax = tax.plus(cess);
  return {
    gain: gain.toDecimalPlaces(0).toNumber(),
    term,
    rateLabel,
    exemption: exemption.toDecimalPlaces(0).toNumber(),
    taxableGain: taxableGain.toDecimalPlaces(0).toNumber(),
    tax: tax.toDecimalPlaces(0).toNumber(),
    cess: cess.toDecimalPlaces(0).toNumber(),
    totalTax: totalTax.toDecimalPlaces(0).toNumber(),
    netProceeds: new Decimal(input.sale).minus(totalTax).toDecimalPlaces(0).toNumber(),
  };
}

// ---------------------------------------------------------------------------
// Salary in-hand
// ---------------------------------------------------------------------------

export interface SalaryInput {
  readonly ctc: number;
  readonly basicPercent: number;
  readonly capPfAtCeiling: boolean;
  readonly includeGratuity: boolean;
  readonly professionalTax: number;
  readonly regime: 'new' | 'old';
  readonly oldRegimeDeductions: number;
}

export interface SalaryResult {
  readonly basic: number;
  readonly employerPf: number;
  readonly gratuity: number;
  readonly grossSalary: number;
  readonly employeePf: number;
  readonly incomeTax: number;
  readonly inHandYearly: number;
  readonly inHandMonthly: number;
}

export function calculateSalary(input: SalaryInput): SalaryResult {
  const S = EXTRA_RULES.salary;
  const ctc = Math.max(0, input.ctc);
  const basic = (ctc * input.basicPercent) / 100;
  const pfWage = input.capPfAtCeiling ? Math.min(basic, S.pfWageCeilingMonthly * 12) : basic;
  const pf = Math.round((pfWage * S.pfRate) / 100);
  const gratuity = input.includeGratuity ? Math.round((basic * S.gratuityRate) / 100) : 0;
  const grossSalary = Math.max(0, Math.round(ctc - pf - gratuity));
  const tax = calculateIncomeTax({
    grossIncome: grossSalary,
    isSalaried: true,
    ageGroup: 'below60',
    // Professional tax is deductible only in the old regime.
    oldRegimeDeductions: input.oldRegimeDeductions + input.professionalTax,
  });
  const incomeTax = input.regime === 'new' ? tax.newRegime.totalTax : tax.oldRegime.totalTax;
  const inHandYearly = Math.max(0, grossSalary - pf - input.professionalTax - incomeTax);
  return {
    basic: Math.round(basic),
    employerPf: pf,
    gratuity,
    grossSalary,
    employeePf: pf,
    incomeTax,
    inHandYearly,
    inHandMonthly: Math.round(inHandYearly / 12),
  };
}

// ---------------------------------------------------------------------------
// FIRE
// ---------------------------------------------------------------------------

export interface FireInput {
  readonly annualExpenses: number;
  readonly currentAge: number;
  readonly currentCorpus: number;
  readonly monthlyInvestment: number;
  readonly returnRate: number;
  readonly inflationRate: number;
  readonly withdrawalRate: number;
}

export interface FireResult {
  readonly fireNumberToday: number;
  /** null when the target is not reached by age 100. */
  readonly fireAge: number | null;
  readonly yearsToFire: number | null;
  readonly corpusNeededThen: number;
  readonly expensesThen: number;
}

/** Month-by-month simulation: corpus grows and gets the monthly investment until it covers inflated expenses / SWR. */
export function calculateFire(input: FireInput): FireResult {
  const swr = input.withdrawalRate / 100;
  const fireNumberToday = swr > 0 ? Math.round(input.annualExpenses / swr) : 0;
  const i = input.returnRate / 12 / 100;
  const maxMonths = Math.max(0, (100 - input.currentAge) * 12);
  let corpus = input.currentCorpus;
  for (let m = 0; m <= maxMonths; m++) {
    const expenses = input.annualExpenses * (1 + input.inflationRate / 100) ** (m / 12);
    const target = swr > 0 ? expenses / swr : Number.POSITIVE_INFINITY;
    if (corpus >= target) {
      const years = m / 12;
      return {
        fireNumberToday,
        fireAge: Math.round((input.currentAge + years) * 10) / 10,
        yearsToFire: Math.round(years * 10) / 10,
        corpusNeededThen: Math.round(target),
        expensesThen: Math.round(expenses),
      };
    }
    corpus = corpus * (1 + i) + input.monthlyInvestment;
  }
  const finalExpenses = input.annualExpenses * (1 + input.inflationRate / 100) ** (maxMonths / 12);
  return {
    fireNumberToday,
    fireAge: null,
    yearsToFire: null,
    corpusNeededThen: swr > 0 ? Math.round(finalExpenses / swr) : 0,
    expensesThen: Math.round(finalExpenses),
  };
}

// ---------------------------------------------------------------------------
// Calculator configs (rendered by components/tools/CalculatorTool.tsx)
// ---------------------------------------------------------------------------

const nsc: CalculatorConfig = {
  slug: 'nsc',
  fields: [
    num('deposit', 'Amount invested (Rs)', 100_000, 1_000, 1_000_000_000, {
      hint: 'Minimum Rs 1,000, in multiples of Rs 100. No upper limit.',
    }),
    num('rate', 'Interest rate (%)', EXTRA_RULES.nsc.rate, 0, 20, {
      hint: 'Rate for Q3 FY 2026-27. The rate on the day you buy stays fixed for 5 years.',
    }),
  ],
  compute(v): CalcOutput {
    const r = calculateNsc(v.num('deposit'), v.num('rate'));
    return {
      summary: [
        { label: 'Maturity value after 5 years', value: inr(r.maturityAmount) },
        { label: 'Amount invested', value: inr(v.num('deposit')) },
        { label: 'Interest earned', value: inr(r.totalInterest) },
      ],
      notes: [
        'Interest is added each year and paid at maturity. It is taxable at your slab rate.',
        'In the old regime the deposit and the yearly reinvested interest (years 1 to 4) can count for the 80C-type deduction.',
      ],
      tables: [
        {
          caption: 'Year-by-year interest',
          columns: ['Year', 'Interest', 'Value at year end'],
          rows: r.schedule.map((row) => [String(row.year), inr(row.interest), inr(row.closing)]),
        },
      ],
    };
  },
};

const SLAB_OPTIONS = [0, 5, 10, 15, 20, 25, 30].map((rate) => ({ value: String(rate), label: `${rate}%` }));

const capitalGains: CalculatorConfig = {
  slug: 'capital-gains',
  fields: [
    {
      kind: 'select',
      name: 'asset',
      label: 'What did you sell?',
      default: 'equity',
      options: [
        { value: 'equity', label: 'Listed shares or equity mutual fund units (STT paid)' },
        { value: 'other', label: 'Gold, property, unlisted shares, bonds and other assets' },
        { value: 'debt-mf', label: 'Debt mutual fund bought on or after 1 Apr 2023' },
      ],
    },
    num('cost', 'Purchase cost (Rs)', 500_000, 0, 100_000_000_000),
    num('sale', 'Sale value (Rs)', 800_000, 0, 100_000_000_000),
    num('months', 'Months held', 30, 0, 1_200, { integer: true }),
    {
      kind: 'select',
      name: 'slab',
      label: 'Your income tax slab rate',
      default: '30',
      hint: 'Used only where gains are taxed at slab rates.',
      options: SLAB_OPTIONS,
    },
    num('used', 'Equity LTCG exemption already used this year (Rs)', 0, 0, 125_000, {
      hint: 'Only for long-term listed equity. The yearly exemption is Rs 1,25,000.',
    }),
  ],
  compute(v): CalcOutput {
    const r = calculateCapitalGains({
      asset: v.str('asset') as CapitalAsset,
      cost: v.num('cost'),
      sale: v.num('sale'),
      monthsHeld: v.num('months'),
      slabRate: Number(v.str('slab')),
      exemptionUsed: v.num('used'),
    });
    const notes = [
      'Cost includes purchase price and transfer costs such as brokerage and stamp duty.',
      'Surcharge is not included. It applies above Rs 50 lakh of total income.',
    ];
    if (r.gain < 0)
      notes.unshift('This is a capital loss. It can be set off against other gains under the set-off rules.');
    if (v.str('asset') === 'other')
      notes.push(
        'Land or buildings bought before 23 Jul 2024 by a resident individual may have a choice of 20% with indexation. Check the official rules.',
      );
    return {
      summary: [
        { label: 'Total tax on this sale', value: inr(r.totalTax) },
        { label: 'Capital gain', value: inr(r.gain) },
        { label: 'Type', value: r.term === 'long' ? 'Long-term' : 'Short-term' },
        { label: 'Tax rate', value: r.rateLabel },
        { label: 'Amount left after tax', value: inr(r.netProceeds) },
      ],
      notes,
      tables: [
        {
          caption: 'How the tax is worked out',
          columns: ['Item', 'Amount'],
          rows: [
            ['Capital gain', inr(r.gain)],
            ['Exemption used', inr(r.exemption)],
            ['Taxable gain', inr(r.taxableGain)],
            ['Tax', inr(r.tax)],
            ['Health and education cess (4%)', inr(r.cess)],
            ['Total tax', inr(r.totalTax)],
          ],
        },
      ],
    };
  },
};

const salary: CalculatorConfig = {
  slug: 'salary-in-hand',
  fields: [
    num('ctc', 'Yearly CTC (Rs)', 1_200_000, 0, 1_000_000_000),
    num('basic', 'Basic pay as % of CTC', 40, 10, 100, {
      hint: 'Many employers use 40% to 50%. Check your offer letter.',
    }),
    check(
      'cap',
      'PF on the Rs 15,000 wage ceiling (Rs 1,800 a month)',
      true,
      'Untick if PF is on your full basic pay.',
    ),
    check('gratuity', 'CTC includes gratuity (4.81% of basic)', true),
    num('pt', 'Professional tax per year (Rs)', 2_400, 0, 2_500, {
      hint: 'Depends on your state. Some states have none.',
    }),
    {
      kind: 'select',
      name: 'regime',
      label: 'Tax regime',
      default: 'new',
      options: [
        { value: 'new', label: 'New regime (default)' },
        { value: 'old', label: 'Old regime' },
      ],
    },
    num('deductions', 'Old regime deductions (Rs)', 150_000, 0, 100_000_000, {
      hint: 'Used only in the old regime: 80C, 80D, exempt HRA and others.',
    }),
  ],
  compute(v): CalcOutput {
    const r = calculateSalary({
      ctc: v.num('ctc'),
      basicPercent: v.num('basic'),
      capPfAtCeiling: v.bool('cap'),
      includeGratuity: v.bool('gratuity'),
      professionalTax: v.num('pt'),
      regime: v.str('regime') === 'old' ? 'old' : 'new',
      oldRegimeDeductions: v.num('deductions'),
    });
    return {
      summary: [
        { label: 'Monthly in-hand salary', value: inr(r.inHandMonthly) },
        { label: 'Yearly in-hand salary', value: inr(r.inHandYearly) },
        { label: 'Income tax for the year', value: inr(r.incomeTax) },
        { label: 'Your PF for the year', value: inr(r.employeePf) },
      ],
      notes: [
        'An estimate. Your payslip may differ because of allowances, bonuses, perks and employer policy.',
        'Tax uses the TY 2026-27 slabs for a resident below 60.',
      ],
      tables: [
        {
          caption: 'From CTC to in-hand',
          columns: ['Item', 'Yearly'],
          rows: [
            ['CTC', inr(v.num('ctc'))],
            ['Basic pay', inr(r.basic)],
            ['Minus employer PF', inr(r.employerPf)],
            ['Minus gratuity', inr(r.gratuity)],
            ['Gross salary', inr(r.grossSalary)],
            ['Minus your PF', inr(r.employeePf)],
            ['Minus professional tax', inr(v.num('pt'))],
            ['Minus income tax', inr(r.incomeTax)],
            ['In-hand salary', inr(r.inHandYearly)],
          ],
        },
      ],
    };
  },
};

const fire: CalculatorConfig = {
  slug: 'fire',
  fields: [
    num('expenses', 'Yearly expenses today (Rs)', 600_000, 1_000, 1_000_000_000),
    num('age', 'Current age', 30, 15, 90, { integer: true }),
    num('corpus', 'Investments you have now (Rs)', 1_000_000, 0, 10_000_000_000),
    num('monthly', 'Monthly investment (Rs)', 50_000, 0, 100_000_000),
    num('rate', 'Expected yearly return (%)', 10, 0, 30),
    num('inflation', 'Inflation (%)', 6, 0, 20),
    num('swr', 'Safe withdrawal rate (%)', 3.5, 1, 10, {
      hint: 'The share of the corpus you plan to spend each year. Many Indian planners use 3% to 3.5%.',
    }),
  ],
  compute(v): CalcOutput {
    const r = calculateFire({
      annualExpenses: v.num('expenses'),
      currentAge: v.num('age'),
      currentCorpus: v.num('corpus'),
      monthlyInvestment: v.num('monthly'),
      returnRate: v.num('rate'),
      inflationRate: v.num('inflation'),
      withdrawalRate: v.num('swr'),
    });
    return {
      summary: [
        {
          label: 'Financial independence age',
          value: r.fireAge === null ? 'Not reached by age 100' : `${r.fireAge} (in ${r.yearsToFire} years)`,
        },
        { label: 'FIRE number in today’s money', value: inr(r.fireNumberToday) },
        { label: 'Corpus needed at that age', value: inr(r.corpusNeededThen) },
        { label: 'Yearly expenses at that age', value: inr(r.expensesThen) },
      ],
      notes: [
        `FIRE number = yearly expenses / withdrawal rate (${pct(v.num('swr'))}).`,
        'Returns are assumed steady. Real markets move up and down, so plan with a margin.',
      ],
    };
  },
};

export const EXTRA_CALCULATORS: readonly CalculatorConfig[] = [nsc, capitalGains, salary, fire];
