// Calculators ported from the retired oriz-finance site: its catalogue listed them and oriz-money lacked them.
// Compound interest, savings goal, TDS on salary, leave encashment, loan eligibility (FOIR and LTV), loan
// comparison and prepayment impact. Pure TypeScript, unit tested in tests/unit/ported.test.ts.
import Decimal from 'decimal.js';
import { type CalcOutput, type CalculatorConfig, check, num, type ResultItem } from './calculators';
import { formatINR, formatPercent } from './format';
import { calculateIncomeTax, calculateLoanEmi, type TaxAgeGroup } from './formulas';
import { INDIA_FINANCE_RULES, type RateSource } from './rules';

const inr = (n: number): string => formatINR(n);
const pct = (n: number): string => formatPercent(n);

export const PORTED_RULES = {
  leaveEncashment: {
    /** Section 10(10AA) cap for non-government employees, raised to Rs 25 lakh from 1 Apr 2023. */
    nonGovernmentCap: 2_500_000,
    maxMonthsOfSalary: 10,
    maxLeaveDaysPerYear: 30,
    source: {
      label: 'Income Tax Department: benefits allowable to employees (leave encashment, Rs 25,00,000 limit)',
      url: 'https://wm.incometaxindia.gov.in/w/employees-benefits-allowable',
      checkedOn: '2026-12-11',
      validFrom: '2023-04-01',
      validTo: null,
    } satisfies RateSource,
  },
  housingLtv: {
    /** Highest loan-to-value ratio for a housing loan to an individual, by loan size. */
    tiers: [
      { upto: 3_000_000, ltvPercent: 90 },
      { upto: 7_500_000, ltvPercent: 80 },
      { upto: null, ltvPercent: 75 },
    ],
    source: {
      label: 'RBI (Housing Finance Companies) Directions, 2025, para 58: LTV ratio for housing loans',
      url: 'https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=12939',
      checkedOn: '2026-12-11',
      validFrom: '2025-11-28',
      validTo: null,
    } satisfies RateSource,
  },
  prepayment: {
    source: {
      label:
        'RBI (Pre-payment Charges on Loans) Directions, 2025: no charges on floating rate non-business loans',
      url: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12878',
      checkedOn: '2026-12-11',
      validFrom: '2026-01-01',
      validTo: null,
    } satisfies RateSource,
  },
} as const;

/** "3 years 4 months" style label for a month count. */
export function monthsLabel(months: number): string {
  const y = Math.floor(months / 12);
  const m = months % 12;
  const parts: string[] = [];
  if (y > 0) parts.push(`${y} ${y === 1 ? 'year' : 'years'}`);
  if (m > 0 || y === 0) parts.push(`${m} ${m === 1 ? 'month' : 'months'}`);
  return parts.join(' ');
}

// ---------------------------------------------------------------------------
// Compound interest
// ---------------------------------------------------------------------------

export type CompoundFrequency = 'yearly' | 'half-yearly' | 'quarterly' | 'monthly' | 'daily';

export const COMPOUNDS_PER_YEAR: Readonly<Record<CompoundFrequency, number>> = {
  yearly: 1,
  'half-yearly': 2,
  quarterly: 4,
  monthly: 12,
  daily: 365,
};

export interface CompoundResult {
  readonly maturityAmount: number;
  readonly totalInterest: number;
  /** Effective yearly yield in percent, rounded to 2 decimals. */
  readonly effectiveYield: number;
  readonly schedule: readonly { year: number; interest: number; closing: number }[];
}

/** A = P x (1 + r/n)^(n x t), shown year by year. */
export function calculateCompoundInterest(
  principal: number,
  annualRate: number,
  years: number,
  frequency: CompoundFrequency,
): CompoundResult {
  const n = COMPOUNDS_PER_YEAR[frequency];
  const p = new Decimal(Math.max(0, principal));
  const yearFactor = new Decimal(1).plus(new Decimal(annualRate).div(100).div(n)).pow(n);
  let balance = p;
  const schedule: { year: number; interest: number; closing: number }[] = [];
  for (let year = 1; year <= Math.floor(years); year++) {
    const next = balance.times(yearFactor);
    schedule.push({
      year,
      interest: next.minus(balance).toDecimalPlaces(0).toNumber(),
      closing: next.toDecimalPlaces(0).toNumber(),
    });
    balance = next;
  }
  const maturityAmount = balance.toDecimalPlaces(0).toNumber();
  return {
    maturityAmount,
    totalInterest: maturityAmount - p.toDecimalPlaces(0).toNumber(),
    effectiveYield: yearFactor.minus(1).times(100).toDecimalPlaces(2).toNumber(),
    schedule,
  };
}

// ---------------------------------------------------------------------------
// Savings goal
// ---------------------------------------------------------------------------

export interface SavingsGoalInput {
  readonly target: number;
  readonly currentSavings: number;
  readonly monthlySaving: number;
  readonly annualRate: number;
}

export interface SavingsGoalResult {
  /** null when the goal is not reached within 100 years. */
  readonly months: number | null;
  readonly totalDeposited: number;
  readonly interestEarned: number;
  readonly finalBalance: number;
}

const MAX_GOAL_MONTHS = 1_200;

/** Month by month: the balance earns one month of interest, then the monthly saving is added. */
export function calculateSavingsGoal(input: SavingsGoalInput): SavingsGoalResult {
  const target = new Decimal(Math.max(0, input.target));
  const monthly = new Decimal(Math.max(0, input.monthlySaving));
  const i = new Decimal(Math.max(0, input.annualRate)).div(12).div(100);
  let balance = new Decimal(Math.max(0, input.currentSavings));
  let deposited = balance;
  const done = (months: number | null): SavingsGoalResult => ({
    months,
    totalDeposited: deposited.toDecimalPlaces(0).toNumber(),
    interestEarned: balance.minus(deposited).toDecimalPlaces(0).toNumber(),
    finalBalance: balance.toDecimalPlaces(0).toNumber(),
  });
  if (balance.gte(target)) return done(0);
  for (let m = 1; m <= MAX_GOAL_MONTHS; m++) {
    balance = balance.times(i.plus(1)).plus(monthly);
    deposited = deposited.plus(monthly);
    if (balance.gte(target)) return done(m);
  }
  return done(null);
}

// ---------------------------------------------------------------------------
// TDS on salary
// ---------------------------------------------------------------------------

export interface SalaryTdsInput {
  readonly grossSalary: number;
  readonly regime: 'new' | 'old';
  readonly ageGroup: TaxAgeGroup;
  readonly oldRegimeDeductions: number;
  /** Salary months left in the financial year, this month included (1 to 12). */
  readonly monthsLeft: number;
  readonly tdsSoFar: number;
}

export interface SalaryTdsResult {
  readonly yearlyTax: number;
  readonly newRegimeTax: number;
  readonly oldRegimeTax: number;
  readonly remainingTax: number;
  readonly monthlyTds: number;
}

/** The employer estimates the tax for the whole year and spreads what is still due over the months left. */
export function calculateSalaryTds(input: SalaryTdsInput): SalaryTdsResult {
  const tax = calculateIncomeTax({
    grossIncome: input.grossSalary,
    isSalaried: true,
    ageGroup: input.ageGroup,
    oldRegimeDeductions: input.oldRegimeDeductions,
  });
  const newRegimeTax = tax.newRegime.totalTax;
  const oldRegimeTax = tax.oldRegime.totalTax;
  const yearlyTax = input.regime === 'new' ? newRegimeTax : oldRegimeTax;
  const remainingTax = Math.max(0, yearlyTax - Math.max(0, input.tdsSoFar));
  const months = Math.min(12, Math.max(1, Math.floor(input.monthsLeft)));
  return {
    yearlyTax,
    newRegimeTax,
    oldRegimeTax,
    remainingTax,
    monthlyTds: Math.round(remainingTax / months),
  };
}

// ---------------------------------------------------------------------------
// Leave encashment
// ---------------------------------------------------------------------------

export interface LeaveEncashmentInput {
  readonly amountReceived: number;
  /** Average monthly salary (basic + DA + commission on turnover) of the 10 months before leaving. */
  readonly averageMonthlySalary: number;
  readonly unusedLeaveDays: number;
  readonly yearsOfService: number;
  readonly isGovernment: boolean;
  /** Paid at retirement or on leaving the job. Encashment while still in service is fully taxable. */
  readonly onLeaving: boolean;
}

export interface LeaveEncashmentResult {
  readonly leaveDaysCounted: number;
  readonly cashForLeave: number;
  readonly tenMonthsSalary: number;
  readonly cap: number;
  readonly exempt: number;
  readonly taxable: number;
}

export function calculateLeaveEncashment(input: LeaveEncashmentInput): LeaveEncashmentResult {
  const R = PORTED_RULES.leaveEncashment;
  const received = Math.max(0, input.amountReceived);
  const avg = new Decimal(Math.max(0, input.averageMonthlySalary));
  const leaveDaysCounted = Math.min(
    Math.max(0, input.unusedLeaveDays),
    R.maxLeaveDaysPerYear * Math.max(0, Math.floor(input.yearsOfService)),
  );
  const cashForLeave = avg.times(leaveDaysCounted).div(30).toDecimalPlaces(0).toNumber();
  const tenMonthsSalary = avg.times(R.maxMonthsOfSalary).toDecimalPlaces(0).toNumber();
  let exempt = 0;
  if (input.onLeaving) {
    exempt = input.isGovernment
      ? received
      : Math.min(received, cashForLeave, tenMonthsSalary, R.nonGovernmentCap);
  }
  return {
    leaveDaysCounted,
    cashForLeave,
    tenMonthsSalary,
    cap: R.nonGovernmentCap,
    exempt: Math.round(exempt),
    taxable: Math.round(received - exempt),
  };
}

// ---------------------------------------------------------------------------
// Loan eligibility (FOIR and LTV)
// ---------------------------------------------------------------------------

export interface LoanEligibilityInput {
  readonly netMonthlyIncome: number;
  readonly existingEmis: number;
  /** Fixed obligation to income ratio the lender allows, in percent. */
  readonly foirPercent: number;
  readonly annualRate: number;
  readonly tenureMonths: number;
  /** 0 skips the LTV check. */
  readonly propertyValue: number;
}

export interface LoanEligibilityResult {
  readonly maxEmi: number;
  readonly loanByIncome: number;
  readonly loanByLtv: number | null;
  readonly eligibleLoan: number;
  readonly ltvPercent: number | null;
}

/** Largest housing loan the RBI LTV tiers allow on a property of this value. */
export function maxLoanByLtv(propertyValue: number): number {
  const v = new Decimal(Math.max(0, propertyValue));
  let best = new Decimal(0);
  let floor = new Decimal(0);
  for (const tier of PORTED_RULES.housingLtv.tiers) {
    const byValue = v.times(tier.ltvPercent).div(100);
    // A tier only applies to loans above the previous tier's ceiling.
    if (byValue.gt(floor) || floor.eq(0)) {
      const cap = tier.upto === null ? byValue : Decimal.min(byValue, tier.upto);
      best = Decimal.max(best, cap);
    }
    if (tier.upto !== null) floor = new Decimal(tier.upto);
  }
  return best.toDecimalPlaces(0).toNumber();
}

export function calculateLoanEligibility(input: LoanEligibilityInput): LoanEligibilityResult {
  const income = new Decimal(Math.max(0, input.netMonthlyIncome));
  const maxEmi = Decimal.max(
    0,
    income.times(input.foirPercent).div(100).minus(Math.max(0, input.existingEmis)),
  );
  const n = Math.max(0, Math.floor(input.tenureMonths));
  const r = new Decimal(Math.max(0, input.annualRate)).div(12).div(100);
  let byIncome: Decimal;
  if (n === 0) byIncome = new Decimal(0);
  else if (r.eq(0)) byIncome = maxEmi.times(n);
  else byIncome = maxEmi.times(new Decimal(1).minus(r.plus(1).pow(-n))).div(r);
  const loanByIncome = byIncome.toDecimalPlaces(0).toNumber();
  const loanByLtv = input.propertyValue > 0 ? maxLoanByLtv(input.propertyValue) : null;
  const eligibleLoan = loanByLtv === null ? loanByIncome : Math.min(loanByIncome, loanByLtv);
  return {
    maxEmi: maxEmi.toDecimalPlaces(0).toNumber(),
    loanByIncome,
    loanByLtv,
    eligibleLoan,
    ltvPercent:
      input.propertyValue > 0 ? Math.round((eligibleLoan / input.propertyValue) * 10_000) / 100 : null,
  };
}

// ---------------------------------------------------------------------------
// Loan comparison
// ---------------------------------------------------------------------------

export interface LoanOffer {
  readonly principal: number;
  readonly annualRate: number;
  readonly tenureMonths: number;
  /** Processing fee and other one-time charges, GST included. */
  readonly fees: number;
}

export interface LoanOfferCost {
  readonly emi: number;
  readonly totalInterest: number;
  readonly totalCost: number;
  readonly totalPaid: number;
}

export interface LoanComparisonResult {
  readonly a: LoanOfferCost;
  readonly b: LoanOfferCost;
  readonly cheaper: 'a' | 'b' | 'tie';
  /** How much less the cheaper loan costs (interest + fees). */
  readonly difference: number;
}

function offerCost(o: LoanOffer): LoanOfferCost {
  const r = calculateLoanEmi({
    principal: o.principal,
    annualRate: o.annualRate,
    tenureMonths: o.tenureMonths,
  });
  const fees = Math.max(0, o.fees);
  return {
    emi: r.monthlyEmi,
    totalInterest: Math.round(r.totalInterest),
    totalCost: Math.round(r.totalInterest + fees),
    totalPaid: Math.round(r.totalPayment + fees),
  };
}

export function compareLoans(a: LoanOffer, b: LoanOffer): LoanComparisonResult {
  const ca = offerCost(a);
  const cb = offerCost(b);
  const diff = cb.totalCost - ca.totalCost;
  return { a: ca, b: cb, cheaper: diff > 0 ? 'a' : diff < 0 ? 'b' : 'tie', difference: Math.abs(diff) };
}

// ---------------------------------------------------------------------------
// Prepayment impact
// ---------------------------------------------------------------------------

export interface PrepaymentPlanInput {
  readonly principal: number;
  readonly annualRate: number;
  readonly tenureMonths: number;
  readonly lumpSum: number;
  /** The lump sum is paid right after this EMI number. */
  readonly lumpSumAfterEmi: number;
  /** Extra paid after every 12th EMI. */
  readonly yearlyExtra: number;
}

export interface PrepaymentScenario {
  readonly months: number;
  readonly totalInterest: number;
  readonly interestSaved: number;
  readonly lastEmi: number;
  readonly totalPrepaid: number;
}

export interface PrepaymentImpactResult {
  readonly emi: number;
  readonly baseline: PrepaymentScenario;
  readonly reduceTenure: PrepaymentScenario;
  readonly reduceEmi: PrepaymentScenario;
}

function emiFor(balance: Decimal, r: Decimal, months: number): Decimal {
  if (balance.lte(0) || months <= 0) return new Decimal(0);
  if (r.eq(0)) return balance.div(months);
  const f = r.plus(1).pow(months);
  return balance.times(r).times(f).div(f.minus(1));
}

function simulate(
  input: PrepaymentPlanInput,
  mode: 'none' | 'reduce-tenure' | 'reduce-emi',
): { months: number; interest: Decimal; lastEmi: Decimal; prepaid: Decimal } {
  const n = Math.max(0, Math.floor(input.tenureMonths));
  const r = new Decimal(Math.max(0, input.annualRate)).div(12).div(100);
  let balance = new Decimal(Math.max(0, input.principal));
  let emi = emiFor(balance, r, n);
  let interest = new Decimal(0);
  let prepaid = new Decimal(0);
  let months = 0;
  for (let m = 1; m <= n && balance.gt(0.005); m++) {
    const monthInterest = balance.times(r);
    balance = balance.minus(Decimal.min(balance, emi.minus(monthInterest)));
    interest = interest.plus(monthInterest);
    months = m;
    if (mode === 'none') continue;
    const extra =
      (m === Math.floor(input.lumpSumAfterEmi) ? Math.max(0, input.lumpSum) : 0) +
      (m % 12 === 0 ? Math.max(0, input.yearlyExtra) : 0);
    if (extra > 0 && balance.gt(0.005)) {
      const pay = Decimal.min(balance, extra);
      balance = balance.minus(pay);
      prepaid = prepaid.plus(pay);
      if (mode === 'reduce-emi' && balance.gt(0.005)) emi = emiFor(balance, r, n - m);
    }
  }
  return { months, interest, lastEmi: emi, prepaid };
}

/** Compares no prepayment, prepaying and keeping the EMI, and prepaying and keeping the end date. */
export function calculatePrepaymentImpact(input: PrepaymentPlanInput): PrepaymentImpactResult {
  const base = simulate(input, 'none');
  const scenario = (s: ReturnType<typeof simulate>): PrepaymentScenario => ({
    months: s.months,
    totalInterest: s.interest.toDecimalPlaces(0).toNumber(),
    interestSaved: Decimal.max(0, base.interest.minus(s.interest)).toDecimalPlaces(0).toNumber(),
    lastEmi: s.lastEmi.toDecimalPlaces(0).toNumber(),
    totalPrepaid: s.prepaid.toDecimalPlaces(0).toNumber(),
  });
  return {
    emi: base.lastEmi.toDecimalPlaces(0).toNumber(),
    baseline: scenario(base),
    reduceTenure: scenario(simulate(input, 'reduce-tenure')),
    reduceEmi: scenario(simulate(input, 'reduce-emi')),
  };
}

// ---------------------------------------------------------------------------
// Calculator configs (rendered by components/tools/CalculatorTool.tsx)
// ---------------------------------------------------------------------------

const RATE_HINT = 'Yearly rate in percent.';

const compoundInterest: CalculatorConfig = {
  slug: 'compound-interest',
  fields: [
    num('principal', 'Amount invested (Rs)', 100_000, 1, 10_000_000_000),
    num('rate', 'Interest rate (%)', 7.5, 0, 50, { hint: RATE_HINT }),
    num('years', 'Period (years)', 5, 1, 50, { integer: true }),
    {
      kind: 'select',
      name: 'frequency',
      label: 'Interest is added',
      default: 'quarterly',
      hint: 'Most Indian bank FDs add interest every quarter.',
      options: [
        { value: 'yearly', label: 'Every year' },
        { value: 'half-yearly', label: 'Every 6 months' },
        { value: 'quarterly', label: 'Every quarter' },
        { value: 'monthly', label: 'Every month' },
        { value: 'daily', label: 'Every day' },
      ],
    },
  ],
  compute(v): CalcOutput {
    const r = calculateCompoundInterest(
      v.num('principal'),
      v.num('rate'),
      v.num('years'),
      v.str('frequency') as CompoundFrequency,
    );
    return {
      summary: [
        { label: 'Maturity value', value: inr(r.maturityAmount) },
        { label: 'Interest earned', value: inr(r.totalInterest) },
        { label: 'Effective yearly yield', value: pct(r.effectiveYield) },
      ],
      notes: ['Interest on deposits is taxable at your slab rate. Tax is not taken out here.'],
      tables: [
        {
          caption: 'Year-by-year growth',
          columns: ['Year', 'Interest', 'Value at year end'],
          rows: r.schedule.map((row) => [String(row.year), inr(row.interest), inr(row.closing)]),
        },
      ],
    };
  },
};

const savingsGoal: CalculatorConfig = {
  slug: 'savings-goal',
  fields: [
    num('target', 'Amount you want to save (Rs)', 500_000, 1_000, 10_000_000_000),
    num('current', 'Savings you already have (Rs)', 50_000, 0, 10_000_000_000),
    num('monthly', 'Amount you save each month (Rs)', 10_000, 0, 100_000_000),
    num('rate', 'Interest or return (%)', 7, 0, 30, {
      hint: 'For example a recurring deposit rate. Use 0 to ignore interest.',
    }),
  ],
  compute(v): CalcOutput {
    const r = calculateSavingsGoal({
      target: v.num('target'),
      currentSavings: v.num('current'),
      monthlySaving: v.num('monthly'),
      annualRate: v.num('rate'),
    });
    if (r.months === null) {
      return {
        summary: [],
        error: 'At this monthly saving the goal is not reached within 100 years. Raise the monthly amount.',
      };
    }
    return {
      summary: [
        {
          label: 'Time to reach the goal',
          value: r.months === 0 ? 'Already reached' : monthsLabel(r.months),
        },
        { label: 'Total you put in', value: inr(r.totalDeposited) },
        { label: 'Interest earned', value: inr(r.interestEarned) },
        { label: 'Balance at the end', value: inr(r.finalBalance) },
      ],
      notes: ['Interest is added every month at the rate you entered. Real rates can change.'],
    };
  },
};

const AGE_OPTIONS = [
  { value: 'below60', label: 'Below 60' },
  { value: 'senior60to79', label: '60 to 79' },
  { value: 'superSenior80Plus', label: '80 and over' },
];

const tds: CalculatorConfig = {
  slug: 'tds',
  fields: [
    num('gross', 'Gross yearly salary (Rs)', 1_500_000, 0, 10_000_000_000, {
      hint: 'Salary for the whole financial year, before any deduction.',
    }),
    {
      kind: 'select',
      name: 'regime',
      label: 'Tax regime you told your employer',
      default: 'new',
      options: [
        { value: 'new', label: 'New regime (default)' },
        { value: 'old', label: 'Old regime' },
      ],
    },
    {
      kind: 'select',
      name: 'age',
      label: 'Age during the tax year',
      default: 'below60',
      options: AGE_OPTIONS,
    },
    num('deductions', 'Old regime deductions (Rs)', 150_000, 0, 100_000_000, {
      hint: 'Used only in the old regime: 80C, 80D, exempt HRA, home loan interest and others.',
    }),
    num('monthsLeft', 'Salary months left this year, this month included', 12, 1, 12, {
      integer: true,
      hint: 'April is 12, October is 6, March is 1.',
    }),
    num('paid', 'TDS already deducted this year (Rs)', 0, 0, 10_000_000_000),
  ],
  compute(v): CalcOutput {
    const r = calculateSalaryTds({
      grossSalary: v.num('gross'),
      regime: v.str('regime') === 'old' ? 'old' : 'new',
      ageGroup: v.str('age') as TaxAgeGroup,
      oldRegimeDeductions: v.num('deductions'),
      monthsLeft: v.num('monthsLeft'),
      tdsSoFar: v.num('paid'),
    });
    return {
      summary: [
        { label: 'Monthly TDS for the rest of the year', value: inr(r.monthlyTds) },
        { label: 'Tax for the year', value: inr(r.yearlyTax) },
        { label: 'Tax still to be deducted', value: inr(r.remainingTax) },
      ],
      notes: [
        `Tax year ${INDIA_FINANCE_RULES.taxYear}, with the standard deduction for salaried people, rebate and 4% cess.`,
        'Your employer spreads the tax still due evenly over the months left. A bonus or a new declaration changes it.',
        'Salary from an earlier employer this year is not included. Give those details to your new employer.',
      ],
      tables: [
        {
          caption: 'Tax for the year in each regime',
          columns: ['Regime', 'Tax for the year'],
          rows: [
            ['New regime', inr(r.newRegimeTax)],
            ['Old regime', inr(r.oldRegimeTax)],
          ],
        },
      ],
    };
  },
};

const leaveEncashment: CalculatorConfig = {
  slug: 'leave-encashment',
  fields: [
    num('received', 'Leave encashment received (Rs)', 800_000, 0, 1_000_000_000),
    num('salary', 'Average monthly salary (Rs)', 80_000, 0, 100_000_000, {
      hint: 'Average basic + DA of the 10 months before you left.',
    }),
    num('days', 'Unused earned leave (days)', 240, 0, 3_000, { integer: true }),
    num('years', 'Completed years of service with this employer', 15, 0, 60, { integer: true }),
    check(
      'leaving',
      'Paid when I retired or left the job',
      true,
      'Leave encashed while still working is fully taxable.',
    ),
    check('government', 'I am a central or state government employee', false),
  ],
  compute(v): CalcOutput {
    const r = calculateLeaveEncashment({
      amountReceived: v.num('received'),
      averageMonthlySalary: v.num('salary'),
      unusedLeaveDays: v.num('days'),
      yearsOfService: v.num('years'),
      isGovernment: v.bool('government'),
      onLeaving: v.bool('leaving'),
    });
    const notes = [
      'The exemption applies in both the new and the old regime.',
      'The Rs 25 lakh limit is for your whole working life, across all employers.',
    ];
    if (!v.bool('leaving')) notes.unshift('Leave encashed while you are still in service is fully taxable.');
    else if (v.bool('government'))
      notes.unshift('For government employees leave encashment at retirement is fully tax-free.');
    return {
      summary: [
        { label: 'Tax-free leave encashment', value: inr(r.exempt) },
        { label: 'Taxable leave encashment', value: inr(r.taxable) },
      ],
      notes,
      tables: [
        {
          caption: 'The four limits (the smallest is tax-free)',
          columns: ['Limit', 'Amount'],
          rows: [
            ['Amount received', inr(v.num('received'))],
            [
              `Cash value of ${r.leaveDaysCounted} days of leave (at most 30 days a year)`,
              inr(r.cashForLeave),
            ],
            ['10 months of average salary', inr(r.tenMonthsSalary)],
            ['Limit for non-government employees', inr(r.cap)],
          ],
        },
      ],
    };
  },
};

const loanEligibility: CalculatorConfig = {
  slug: 'loan-eligibility',
  fields: [
    num('income', 'Net monthly income (Rs)', 100_000, 1_000, 1_000_000_000, {
      hint: 'Take-home pay after tax and PF. Add a co-applicant’s income if any.',
    }),
    num('emis', 'EMIs you already pay each month (Rs)', 10_000, 0, 1_000_000_000),
    num('foir', 'Share of income the lender allows for EMIs (%)', 50, 10, 80, {
      hint: 'This is the FOIR. Many lenders use 40% to 60%, depending on income.',
    }),
    num('rate', 'Interest rate (%)', 8.5, 0, 40, { hint: RATE_HINT }),
    num('years', 'Tenure (years)', 20, 1, 30, { integer: true }),
    num('property', 'Property value (Rs)', 0, 0, 100_000_000_000, {
      hint: 'For a home loan. Leave 0 to skip the loan-to-value check.',
    }),
  ],
  compute(v): CalcOutput {
    const r = calculateLoanEligibility({
      netMonthlyIncome: v.num('income'),
      existingEmis: v.num('emis'),
      foirPercent: v.num('foir'),
      annualRate: v.num('rate'),
      tenureMonths: v.num('years') * 12,
      propertyValue: v.num('property'),
    });
    const summary: ResultItem[] = [
      { label: 'Loan you may be eligible for', value: inr(r.eligibleLoan) },
      { label: 'Largest EMI that fits your income', value: inr(r.maxEmi) },
      { label: 'Limit from your income', value: inr(r.loanByIncome) },
    ];
    if (r.loanByLtv !== null) {
      summary.push(
        { label: 'Limit from the property value', value: inr(r.loanByLtv) },
        { label: 'Loan as a share of the property value', value: pct(r.ltvPercent ?? 0) },
      );
    }
    return {
      summary,
      notes: [
        'Lenders also look at your credit score, age, job and the property papers. The final amount is their decision.',
        'RBI limits for housing loans: up to Rs 30 lakh, 90% of the property value; Rs 30 lakh to Rs 75 lakh, 80%; above Rs 75 lakh, 75%.',
        'The rest of the price, stamp duty and registration come from your own money.',
      ],
    };
  },
};

const loanComparison: CalculatorConfig = {
  slug: 'loan-comparison',
  fields: [
    num('aAmount', 'Loan A amount (Rs)', 5_000_000, 1_000, 1_000_000_000),
    num('aRate', 'Loan A interest rate (%)', 8.5, 0, 40),
    num('aYears', 'Loan A tenure (years)', 20, 1, 30, { integer: true }),
    num('aFees', 'Loan A processing fee and charges (Rs)', 10_000, 0, 100_000_000, {
      hint: 'Include GST on the fee.',
    }),
    num('bAmount', 'Loan B amount (Rs)', 5_000_000, 1_000, 1_000_000_000),
    num('bRate', 'Loan B interest rate (%)', 8.75, 0, 40),
    num('bYears', 'Loan B tenure (years)', 20, 1, 30, { integer: true }),
    num('bFees', 'Loan B processing fee and charges (Rs)', 0, 0, 100_000_000),
  ],
  compute(v): CalcOutput {
    const r = compareLoans(
      {
        principal: v.num('aAmount'),
        annualRate: v.num('aRate'),
        tenureMonths: v.num('aYears') * 12,
        fees: v.num('aFees'),
      },
      {
        principal: v.num('bAmount'),
        annualRate: v.num('bRate'),
        tenureMonths: v.num('bYears') * 12,
        fees: v.num('bFees'),
      },
    );
    const verdict =
      r.cheaper === 'tie' ? 'Both cost the same' : `Loan ${r.cheaper.toUpperCase()}, by ${inr(r.difference)}`;
    const row = (label: string, a: number, b: number): string[] => [label, inr(a), inr(b)];
    return {
      summary: [
        { label: 'Lower total cost', value: verdict },
        { label: 'Loan A EMI', value: inr(r.a.emi) },
        { label: 'Loan B EMI', value: inr(r.b.emi) },
      ],
      notes: [
        'Total cost = all the interest over the full tenure + fees. It assumes the rate stays the same.',
        'Floating rates change with the lender’s benchmark rate, so the real cost can differ.',
      ],
      tables: [
        {
          caption: 'Side by side',
          columns: ['Item', 'Loan A', 'Loan B'],
          rows: [
            row('Monthly EMI', r.a.emi, r.b.emi),
            row('Total interest', r.a.totalInterest, r.b.totalInterest),
            row('Fees and charges', v.num('aFees'), v.num('bFees')),
            row('Total cost of the loan', r.a.totalCost, r.b.totalCost),
            row('Everything you pay back', r.a.totalPaid, r.b.totalPaid),
          ],
        },
      ],
    };
  },
};

const prepaymentImpact: CalculatorConfig = {
  slug: 'prepayment-impact',
  fields: [
    num('principal', 'Loan amount still owed (Rs)', 4_000_000, 1_000, 1_000_000_000),
    num('rate', 'Interest rate (%)', 8.5, 0, 40, { hint: RATE_HINT }),
    num('years', 'Tenure left (years)', 15, 1, 30, { integer: true }),
    num('lump', 'One-time prepayment (Rs)', 200_000, 0, 1_000_000_000, { hint: 'Leave 0 for none.' }),
    num('lumpAfter', 'Paid after EMI number', 12, 1, 360, { integer: true }),
    num('yearly', 'Extra prepayment every year (Rs)', 0, 0, 1_000_000_000, {
      hint: 'Paid after every 12th EMI, for example from a yearly bonus.',
    }),
  ],
  compute(v): CalcOutput {
    const months = v.num('years') * 12;
    if (v.num('lump') > 0 && v.num('lumpAfter') > months) {
      return { summary: [], error: `The prepayment must come before EMI number ${months + 1}.` };
    }
    const r = calculatePrepaymentImpact({
      principal: v.num('principal'),
      annualRate: v.num('rate'),
      tenureMonths: months,
      lumpSum: v.num('lump'),
      lumpSumAfterEmi: v.num('lumpAfter'),
      yearlyExtra: v.num('yearly'),
    });
    const t = r.reduceTenure;
    const e = r.reduceEmi;
    return {
      summary: [
        { label: 'Interest saved if you keep the EMI', value: inr(t.interestSaved) },
        { label: 'Loan ends after', value: `${monthsLabel(t.months)} (${months - t.months} EMIs fewer)` },
        { label: 'Interest saved if you lower the EMI', value: inr(e.interestSaved) },
        { label: 'EMI at the end if you lower it', value: inr(e.lastEmi) },
      ],
      notes: [
        `Current EMI: ${inr(r.emi)}. Total prepaid: ${inr(t.totalPrepaid)}.`,
        'Under RBI rules, banks and NBFCs cannot charge for prepaying a floating rate loan taken by an individual for a non-business purpose (loans sanctioned or renewed from 1 Jan 2026).',
        'Fixed rate loans and business loans may still carry a prepayment charge. Check your loan agreement.',
      ],
      tables: [
        {
          caption: 'Three ways to repay',
          columns: ['Item', 'No prepayment', 'Keep EMI, shorter loan', 'Keep end date, lower EMI'],
          rows: [
            ['EMIs paid', String(r.baseline.months), String(t.months), String(e.months)],
            ['Total interest', inr(r.baseline.totalInterest), inr(t.totalInterest), inr(e.totalInterest)],
            ['Interest saved', inr(0), inr(t.interestSaved), inr(e.interestSaved)],
            ['EMI at the end', inr(r.baseline.lastEmi), inr(t.lastEmi), inr(e.lastEmi)],
          ],
        },
      ],
    };
  },
};

export const PORTED_CALCULATORS: readonly CalculatorConfig[] = [
  compoundInterest,
  savingsGoal,
  tds,
  leaveEncashment,
  loanEligibility,
  loanComparison,
  prepaymentImpact,
];
