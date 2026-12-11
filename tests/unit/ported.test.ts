import { describe, expect, it } from 'vitest';
import { explainResult } from '@/lib/explain';
import { defaultRaw, parseValues } from '@/lib/finance/calculators';
import { calculateLoanEmi } from '@/lib/finance/formulas';
import {
  calculateCompoundInterest,
  calculateLeaveEncashment,
  calculateLoanEligibility,
  calculatePrepaymentImpact,
  calculateSalaryTds,
  calculateSavingsGoal,
  compareLoans,
  maxLoanByLtv,
  monthsLabel,
  PORTED_CALCULATORS,
} from '@/lib/finance/ported';
import { MONEY_TOOLS } from '@/lib/tools';

const near = (actual: number, expected: number, tolerance = 1): void => {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);
};

describe('monthsLabel', () => {
  it('writes years and months in words', () => {
    expect(monthsLabel(0)).toBe('0 months');
    expect(monthsLabel(1)).toBe('1 month');
    expect(monthsLabel(12)).toBe('1 year');
    expect(monthsLabel(40)).toBe('3 years 4 months');
  });
});

describe('compound interest', () => {
  it('Rs 1 lakh at 10% added yearly for 2 years is Rs 1,21,000', () => {
    const r = calculateCompoundInterest(100_000, 10, 2, 'yearly');
    expect(r.maturityAmount).toBe(121_000);
    expect(r.totalInterest).toBe(21_000);
    expect(r.effectiveYield).toBe(10);
    expect(r.schedule.map((s) => s.closing)).toEqual([110_000, 121_000]);
  });

  it('quarterly compounding follows P x (1 + r/4)^(4t) and yields about 7.71% at 7.5%', () => {
    const r = calculateCompoundInterest(100_000, 7.5, 5, 'quarterly');
    near(r.maturityAmount, 100_000 * (1 + 0.075 / 4) ** 20);
    expect(r.effectiveYield).toBe(7.71);
    expect(r.schedule).toHaveLength(5);
  });

  it('more frequent compounding earns more', () => {
    const yearly = calculateCompoundInterest(100_000, 8, 10, 'yearly').maturityAmount;
    const monthly = calculateCompoundInterest(100_000, 8, 10, 'monthly').maturityAmount;
    const daily = calculateCompoundInterest(100_000, 8, 10, 'daily').maturityAmount;
    expect(monthly).toBeGreaterThan(yearly);
    expect(daily).toBeGreaterThan(monthly);
  });
});

describe('savings goal', () => {
  it('with no interest, Rs 90,000 left at Rs 10,000 a month takes 9 months', () => {
    const r = calculateSavingsGoal({
      target: 100_000,
      currentSavings: 10_000,
      monthlySaving: 10_000,
      annualRate: 0,
    });
    expect(r.months).toBe(9);
    expect(r.totalDeposited).toBe(100_000);
    expect(r.interestEarned).toBe(0);
  });

  it('interest shortens the time', () => {
    const plain = calculateSavingsGoal({
      target: 500_000,
      currentSavings: 0,
      monthlySaving: 10_000,
      annualRate: 0,
    });
    const withInterest = calculateSavingsGoal({
      target: 500_000,
      currentSavings: 0,
      monthlySaving: 10_000,
      annualRate: 7,
    });
    expect(plain.months).toBe(50);
    expect(withInterest.months ?? 999).toBeLessThan(50);
    expect(withInterest.interestEarned).toBeGreaterThan(0);
  });

  it('is already reached when savings cover the target, and never reached with nothing coming in', () => {
    expect(
      calculateSavingsGoal({ target: 50_000, currentSavings: 60_000, monthlySaving: 0, annualRate: 0 })
        .months,
    ).toBe(0);
    expect(
      calculateSavingsGoal({ target: 50_000, currentSavings: 0, monthlySaving: 0, annualRate: 0 }).months,
    ).toBeNull();
  });
});

describe('TDS on salary', () => {
  const base = { regime: 'new' as const, ageGroup: 'below60' as const, oldRegimeDeductions: 0, tdsSoFar: 0 };

  it('Rs 15 lakh salary in the new regime: Rs 97,500 for the year, Rs 8,125 a month', () => {
    const r = calculateSalaryTds({ ...base, grossSalary: 1_500_000, monthsLeft: 12 });
    expect(r.yearlyTax).toBe(97_500);
    expect(r.monthlyTds).toBe(8_125);
  });

  it('spreads what is still due over the months left', () => {
    const r = calculateSalaryTds({ ...base, grossSalary: 1_500_000, monthsLeft: 6, tdsSoFar: 50_000 });
    expect(r.remainingTax).toBe(47_500);
    expect(r.monthlyTds).toBe(7_917);
  });

  it('Rs 12.75 lakh salary has no TDS in the new regime', () => {
    expect(calculateSalaryTds({ ...base, grossSalary: 1_275_000, monthsLeft: 12 }).monthlyTds).toBe(0);
  });

  it('never goes below zero when more TDS was already deducted', () => {
    const r = calculateSalaryTds({ ...base, grossSalary: 1_500_000, monthsLeft: 3, tdsSoFar: 200_000 });
    expect(r.remainingTax).toBe(0);
    expect(r.monthlyTds).toBe(0);
  });
});

describe('leave encashment', () => {
  const base = {
    amountReceived: 800_000,
    averageMonthlySalary: 80_000,
    unusedLeaveDays: 240,
    yearsOfService: 15,
    isGovernment: false,
    onLeaving: true,
  };

  it('non-government: the smallest of the four limits is tax-free', () => {
    const r = calculateLeaveEncashment(base);
    expect(r.cashForLeave).toBe(640_000);
    expect(r.tenMonthsSalary).toBe(800_000);
    expect(r.exempt).toBe(640_000);
    expect(r.taxable).toBe(160_000);
  });

  it('counts at most 30 days of leave for each year of service', () => {
    expect(
      calculateLeaveEncashment({ ...base, unusedLeaveDays: 300, yearsOfService: 5 }).leaveDaysCounted,
    ).toBe(150);
  });

  it('caps the exemption at Rs 25 lakh', () => {
    const r = calculateLeaveEncashment({
      ...base,
      amountReceived: 3_000_000,
      averageMonthlySalary: 400_000,
      unusedLeaveDays: 300,
      yearsOfService: 20,
    });
    expect(r.exempt).toBe(2_500_000);
    expect(r.taxable).toBe(500_000);
  });

  it('government employees: fully tax-free; while still in service: fully taxable', () => {
    expect(calculateLeaveEncashment({ ...base, isGovernment: true }).exempt).toBe(800_000);
    const working = calculateLeaveEncashment({ ...base, onLeaving: false });
    expect(working.exempt).toBe(0);
    expect(working.taxable).toBe(800_000);
  });
});

describe('loan eligibility', () => {
  it('RBI LTV tiers: 90% up to Rs 30 lakh, 80% up to Rs 75 lakh, 75% above', () => {
    expect(maxLoanByLtv(2_000_000)).toBe(1_800_000);
    expect(maxLoanByLtv(3_300_000)).toBe(2_970_000);
    expect(maxLoanByLtv(4_000_000)).toBe(3_200_000);
    expect(maxLoanByLtv(10_000_000)).toBe(7_500_000);
    expect(maxLoanByLtv(12_000_000)).toBe(9_000_000);
  });

  it('with no interest the loan is the largest EMI times the months', () => {
    const r = calculateLoanEligibility({
      netMonthlyIncome: 100_000,
      existingEmis: 10_000,
      foirPercent: 50,
      annualRate: 0,
      tenureMonths: 120,
      propertyValue: 0,
    });
    expect(r.maxEmi).toBe(40_000);
    expect(r.loanByIncome).toBe(4_800_000);
    expect(r.loanByLtv).toBeNull();
    expect(r.eligibleLoan).toBe(4_800_000);
  });

  it('the EMI on the eligible loan matches the largest EMI', () => {
    const r = calculateLoanEligibility({
      netMonthlyIncome: 100_000,
      existingEmis: 10_000,
      foirPercent: 50,
      annualRate: 8.5,
      tenureMonths: 240,
      propertyValue: 0,
    });
    const emi = calculateLoanEmi({
      principal: r.loanByIncome,
      annualRate: 8.5,
      tenureMonths: 240,
    }).monthlyEmi;
    near(emi, 40_000);
  });

  it('the property value caps the loan', () => {
    const r = calculateLoanEligibility({
      netMonthlyIncome: 300_000,
      existingEmis: 0,
      foirPercent: 50,
      annualRate: 8.5,
      tenureMonths: 240,
      propertyValue: 4_000_000,
    });
    expect(r.loanByLtv).toBe(3_200_000);
    expect(r.eligibleLoan).toBe(3_200_000);
    expect(r.ltvPercent).toBe(80);
  });
});

describe('loan comparison', () => {
  const offer = { principal: 5_000_000, annualRate: 8.5, tenureMonths: 240, fees: 0 };

  it('the same loan with a fee costs exactly the fee more', () => {
    const r = compareLoans({ ...offer, fees: 10_000 }, offer);
    expect(r.cheaper).toBe('b');
    expect(r.difference).toBe(10_000);
    expect(r.a.emi).toBe(r.b.emi);
  });

  it('a lower rate is cheaper, and equal offers tie', () => {
    expect(compareLoans(offer, { ...offer, annualRate: 9 }).cheaper).toBe('a');
    expect(compareLoans(offer, offer).cheaper).toBe('tie');
  });
});

describe('prepayment impact', () => {
  const base = {
    principal: 4_000_000,
    annualRate: 8.5,
    tenureMonths: 180,
    lumpSum: 200_000,
    lumpSumAfterEmi: 12,
    yearlyExtra: 0,
  };

  it('no prepayment changes nothing and matches the EMI calculator', () => {
    const r = calculatePrepaymentImpact({ ...base, lumpSum: 0 });
    expect(r.reduceTenure.interestSaved).toBe(0);
    expect(r.reduceTenure.months).toBe(180);
    const emi = calculateLoanEmi({ principal: 4_000_000, annualRate: 8.5, tenureMonths: 180 });
    near(r.baseline.totalInterest, emi.totalInterest);
    near(r.emi, emi.monthlyEmi);
  });

  it('keeping the EMI saves more interest than keeping the end date', () => {
    const r = calculatePrepaymentImpact(base);
    expect(r.reduceTenure.months).toBeLessThan(180);
    expect(r.reduceEmi.months).toBe(180);
    expect(r.reduceEmi.lastEmi).toBeLessThan(r.emi);
    expect(r.reduceEmi.interestSaved).toBeGreaterThan(0);
    expect(r.reduceTenure.interestSaved).toBeGreaterThan(r.reduceEmi.interestSaved);
    expect(r.reduceTenure.totalPrepaid).toBe(200_000);
  });

  it('a yearly extra payment saves more than the one-time payment alone', () => {
    const once = calculatePrepaymentImpact(base).reduceTenure.interestSaved;
    const yearly = calculatePrepaymentImpact({ ...base, yearlyExtra: 50_000 }).reduceTenure.interestSaved;
    expect(yearly).toBeGreaterThan(once);
  });

  it('with no interest, prepaying half after 6 of 12 EMIs ends the loan at once', () => {
    const r = calculatePrepaymentImpact({
      principal: 120_000,
      annualRate: 0,
      tenureMonths: 12,
      lumpSum: 60_000,
      lumpSumAfterEmi: 6,
      yearlyExtra: 0,
    });
    expect(r.reduceTenure.months).toBe(6);
    expect(r.reduceTenure.totalInterest).toBe(0);
  });
});

describe('ported calculator configs', () => {
  it.each(PORTED_CALCULATORS.map((c) => [c.slug, c] as const))(
    '%s computes with its example values, is a listed tool and gets an explanation',
    (slug, c) => {
      const { values, errors } = parseValues(c, defaultRaw(c));
      expect(errors).toEqual([]);
      const out = c.compute(values);
      expect(out.error).toBeUndefined();
      expect(out.summary.length).toBeGreaterThan(0);
      expect(explainResult(slug, out).length).toBeGreaterThan(0);
      expect(MONEY_TOOLS.some((t) => t.slug === slug && t.kind === 'calculator')).toBe(true);
    },
  );

  it('savings goal reports an error when the goal is out of reach', () => {
    const c = PORTED_CALCULATORS.find((x) => x.slug === 'savings-goal');
    if (!c) throw new Error('missing savings-goal');
    const raw = { ...defaultRaw(c), monthly: '0', rate: '0', current: '0' };
    expect(c.compute(parseValues(c, raw).values).error).toBeDefined();
  });
});
