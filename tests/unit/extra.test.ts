import { describe, expect, it } from 'vitest';
import { explainResult, resultContext } from '@/lib/explain';
import { defaultRaw, parseValues } from '@/lib/finance/calculators';
import {
  calculateCapitalGains,
  calculateFire,
  calculateNsc,
  calculateSalary,
  EXTRA_CALCULATORS,
} from '@/lib/finance/extra';
import { ALL_CALCULATORS, findCalculator } from '@/lib/finance/registry';
import { MONEY_TOOLS } from '@/lib/tools';

const near = (actual: number, expected: number, tolerance = 1): void => {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);
};

describe('NSC', () => {
  it('Rs 1 lakh at 7.7% for 5 years compounds yearly to about Rs 1,44,903', () => {
    const r = calculateNsc(100_000, 7.7);
    near(r.maturityAmount, 100_000 * 1.077 ** 5);
    near(r.maturityAmount, 144_903);
    expect(r.schedule).toHaveLength(5);
    expect(r.totalInterest).toBe(r.maturityAmount - 100_000);
  });
});

describe('capital gains', () => {
  const base = { cost: 500_000, sale: 800_000, slabRate: 30 };

  it('long-term listed equity uses 12.5% above the Rs 1.25 lakh exemption', () => {
    const r = calculateCapitalGains({ ...base, asset: 'equity', monthsHeld: 30 });
    expect(r.term).toBe('long');
    expect(r.exemption).toBe(125_000);
    expect(r.taxableGain).toBe(175_000);
    expect(r.tax).toBe(21_875);
    expect(r.totalTax).toBe(22_750);
  });

  it('short-term listed equity is taxed at 20%', () => {
    const r = calculateCapitalGains({ ...base, asset: 'equity', monthsHeld: 6 });
    expect(r.term).toBe('short');
    expect(r.totalTax).toBe(62_400);
  });

  it('12 months exactly is still short-term for equity', () => {
    expect(calculateCapitalGains({ ...base, asset: 'equity', monthsHeld: 12 }).term).toBe('short');
  });

  it('exemption already used reduces what is left', () => {
    const r = calculateCapitalGains({ ...base, asset: 'equity', monthsHeld: 30, exemptionUsed: 100_000 });
    expect(r.exemption).toBe(25_000);
  });

  it('other assets held over 24 months use 12.5% without indexation', () => {
    const r = calculateCapitalGains({ ...base, asset: 'other', monthsHeld: 30 });
    expect(r.term).toBe('long');
    expect(r.totalTax).toBe(39_000);
  });

  it('debt funds bought after 1 Apr 2023 always use the slab rate', () => {
    const r = calculateCapitalGains({ ...base, asset: 'debt-mf', monthsHeld: 60 });
    expect(r.term).toBe('short');
    expect(r.totalTax).toBe(93_600);
  });

  it('a loss gives no tax', () => {
    const r = calculateCapitalGains({ ...base, sale: 400_000, asset: 'equity', monthsHeld: 30 });
    expect(r.gain).toBe(-100_000);
    expect(r.totalTax).toBe(0);
  });
});

describe('salary in-hand', () => {
  it('Rs 12 lakh CTC with capped PF pays no tax in the new regime', () => {
    const r = calculateSalary({
      ctc: 1_200_000,
      basicPercent: 40,
      capPfAtCeiling: true,
      includeGratuity: true,
      professionalTax: 2_400,
      regime: 'new',
      oldRegimeDeductions: 0,
    });
    expect(r.basic).toBe(480_000);
    expect(r.employerPf).toBe(21_600);
    expect(r.gratuity).toBe(23_088);
    expect(r.grossSalary).toBe(1_155_312);
    expect(r.incomeTax).toBe(0);
    expect(r.inHandYearly).toBe(1_131_312);
    expect(r.inHandMonthly).toBe(94_276);
  });

  it('uncapped PF is 12% of full basic', () => {
    const r = calculateSalary({
      ctc: 1_200_000,
      basicPercent: 40,
      capPfAtCeiling: false,
      includeGratuity: false,
      professionalTax: 0,
      regime: 'new',
      oldRegimeDeductions: 0,
    });
    expect(r.employeePf).toBe(57_600);
    expect(r.grossSalary).toBe(1_142_400);
  });
});

describe('FIRE', () => {
  it('is reached now when the corpus already covers expenses', () => {
    const r = calculateFire({
      annualExpenses: 600_000,
      currentAge: 40,
      currentCorpus: 20_000_000,
      monthlyInvestment: 0,
      returnRate: 8,
      inflationRate: 6,
      withdrawalRate: 4,
    });
    expect(r.fireNumberToday).toBe(15_000_000);
    expect(r.yearsToFire).toBe(0);
    expect(r.fireAge).toBe(40);
  });

  it('is never reached with no savings and no investment', () => {
    const r = calculateFire({
      annualExpenses: 600_000,
      currentAge: 30,
      currentCorpus: 0,
      monthlyInvestment: 0,
      returnRate: 10,
      inflationRate: 6,
      withdrawalRate: 3.5,
    });
    expect(r.fireAge).toBeNull();
  });

  it('more monthly investment reaches FIRE sooner', () => {
    const input = {
      annualExpenses: 600_000,
      currentAge: 30,
      currentCorpus: 1_000_000,
      returnRate: 10,
      inflationRate: 6,
      withdrawalRate: 3.5,
    };
    const slow = calculateFire({ ...input, monthlyInvestment: 30_000 });
    const fast = calculateFire({ ...input, monthlyInvestment: 80_000 });
    expect(slow.yearsToFire).not.toBeNull();
    expect(fast.yearsToFire ?? 99).toBeLessThan(slow.yearsToFire ?? 0);
  });
});

describe('registry and templates', () => {
  it('every calculator tool has a config, and every config has a tool', () => {
    const calcTools = MONEY_TOOLS.filter((t) => t.kind === 'calculator').map((t) => t.slug);
    expect(ALL_CALCULATORS.map((c) => c.slug).sort()).toEqual([...calcTools].sort());
  });

  it.each(EXTRA_CALCULATORS.map((c) => [c.slug, c] as const))(
    '%s computes with its example values',
    (_s, c) => {
      const { values, errors } = parseValues(c, defaultRaw(c));
      expect(errors).toEqual([]);
      const out = c.compute(values);
      expect(out.error).toBeUndefined();
      expect(out.summary.length).toBeGreaterThan(0);
    },
  );

  it('every tool has how-to steps and at least two FAQs', () => {
    for (const t of MONEY_TOOLS) {
      expect(t.seo.steps.length, t.slug).toBe(3);
      expect(t.seo.faqs.length, t.slug).toBeGreaterThanOrEqual(2);
    }
  });

  it('income tax explanation quotes only the computed numbers', () => {
    const c = findCalculator('income-tax');
    if (!c) throw new Error('missing income-tax');
    const out = c.compute(parseValues(c, defaultRaw(c)).values);
    const text = explainResult('income-tax', out).join(' ');
    const newTax = out.summary.find((s) => s.label === 'Tax in the new regime')?.value ?? 'missing';
    expect(text).toContain(newTax);
    expect(text).not.toMatch(/you should|we recommend/i);
  });

  it('every calculator gets at least one explanation sentence', () => {
    for (const c of ALL_CALCULATORS) {
      const out = c.compute(parseValues(c, defaultRaw(c)).values);
      expect(explainResult(c.slug, out).length, c.slug).toBeGreaterThan(0);
    }
  });

  it('an error result gets no explanation', () => {
    expect(explainResult('sip', { summary: [], error: 'bad' })).toEqual([]);
  });

  it('AI context lists the summary numbers', () => {
    const ctx = resultContext('SIP', { summary: [{ label: 'Future value', value: '₹1' }], notes: ['n'] });
    expect(ctx).toBe('Calculator: SIP\nFuture value: ₹1\nNote: n');
  });
});
