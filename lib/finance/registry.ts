// One lookup for every calculator config: the engine ported from oriz-in plus the ones added here.
import { CALCULATORS, type CalculatorConfig } from './calculators';
import { EXTRA_CALCULATORS } from './extra';
import { PORTED_CALCULATORS } from './ported';

export const ALL_CALCULATORS: readonly CalculatorConfig[] = [
  ...CALCULATORS,
  ...EXTRA_CALCULATORS,
  ...PORTED_CALCULATORS,
];

export function findCalculator(slug: string): CalculatorConfig | undefined {
  return ALL_CALCULATORS.find((c) => c.slug === slug);
}
