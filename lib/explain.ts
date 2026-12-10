// No-AI explanations (round 21 swap: "money template sentences"). Each sentence is built only from numbers the
// calculator already computed, so it can never invent a figure. YMYL: it explains, it never advises.
import type { CalcOutput, ResultItem } from './finance/calculators';

function value(summary: readonly ResultItem[], label: string): string | undefined {
  return summary.find((s) => s.label === label)?.value;
}

type Template = (summary: readonly ResultItem[]) => string[];

const TEMPLATES: Readonly<Record<string, Template>> = {
  'income-tax': (s) => {
    const n = value(s, 'Tax in the new regime');
    const o = value(s, 'Tax in the old regime');
    const better = value(s, 'Better choice');
    const out: string[] = [];
    if (n && o)
      out.push(`With these numbers you would pay ${n} in the new regime and ${o} in the old regime.`);
    if (better) out.push(better);
    out.push(
      'The old regime only wins when your deductions (80C, 80D, HRA, home loan interest) are large enough to beat the lower new regime slabs and the bigger rebate.',
    );
    return out;
  },
  'salary-in-hand': (s) => {
    const m = value(s, 'Monthly in-hand salary');
    const t = value(s, 'Income tax for the year');
    const pf = value(s, 'Your PF for the year');
    const out: string[] = [];
    if (m) out.push(`You would take home about ${m} a month.`);
    if (t && pf) out.push(`Over the year, ${t} goes to income tax and ${pf} goes into your own PF account.`);
    out.push('Your PF is still your money: it earns interest and is paid out later, usually at retirement.');
    return out;
  },
  sip: (s) => {
    const inv = value(s, 'Total invested');
    const fv = value(s, 'Future value');
    const real = value(s, 'Future value in today’s money');
    const out: string[] = [];
    if (inv && fv) out.push(`You put in ${inv} in total, and at the assumed return it could grow to ${fv}.`);
    if (real) out.push(`After inflation, that future amount would buy about what ${real} buys today.`);
    out.push('The return is an assumption, not a promise. Markets can do better or worse in any year.');
    return out;
  },
  'step-up-sip': (s) => {
    const fv = value(s, 'Future value');
    const last = value(s, 'Monthly SIP in the last year');
    return [
      ...(fv && last
        ? [
            `Raising the SIP each year could build ${fv}, with the SIP reaching ${last} a month in the last year.`,
          ]
        : []),
      'Stepping up keeps your investing in line with a rising income.',
    ];
  },
  fire: (s) => {
    const age = value(s, 'Financial independence age');
    const num = value(s, 'FIRE number in today’s money');
    return [
      ...(age ? [`On these assumptions you reach financial independence at: ${age}.`] : []),
      ...(num ? [`In today’s money you need about ${num} invested to cover your yearly expenses.`] : []),
      'A lower withdrawal rate is safer but needs a bigger corpus.',
    ];
  },
  'capital-gains': (s) => {
    const tax = value(s, 'Total tax on this sale');
    const type = value(s, 'Type');
    const rate = value(s, 'Tax rate');
    return [
      ...(type && rate ? [`This is a ${type.toLowerCase()} gain, taxed at ${rate}.`] : []),
      ...(tax ? [`The tax on this sale, including 4% cess, is ${tax}.`] : []),
    ];
  },
};

function loanTemplate(s: readonly ResultItem[]): string[] {
  const emi = value(s, 'Monthly EMI');
  const interest = value(s, 'Total interest');
  const saved = value(s, 'Interest saved');
  const out: string[] = [];
  if (emi && interest)
    out.push(`You would pay ${emi} a month, and ${interest} in interest over the whole loan.`);
  if (saved) out.push(`The part prepayment saves ${saved} of interest.`);
  out.push('Early EMIs are mostly interest; the principal share grows over time.');
  return out;
}

/** Plain-English sentences for a calculator result. Empty when the result has an error. */
export function explainResult(slug: string, output: CalcOutput): string[] {
  if (output.error || output.summary.length === 0) return [];
  if (slug.endsWith('-loan-emi')) return loanTemplate(output.summary);
  const template = TEMPLATES[slug];
  if (template) return template(output.summary);
  const [first, second] = output.summary;
  const out: string[] = [];
  if (first) out.push(`${first.label}: ${first.value}.`);
  if (second) out.push(`${second.label}: ${second.value}.`);
  return out;
}

/** The computed numbers as plain text, for the optional AI follow-up panel. */
export function resultContext(toolName: string, output: CalcOutput): string {
  const lines = [`Calculator: ${toolName}`, ...output.summary.map((s) => `${s.label}: ${s.value}`)];
  for (const note of output.notes ?? []) lines.push(`Note: ${note}`);
  return lines.join('\n');
}
