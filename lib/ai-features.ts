// The AI features of Oriz Money, for the shared AI settings page (`AiSettingsPanel features`) and for each panel's
// privacy floor. Calculator inputs are money details (salary, loans, holdings), so every feature has the `no-log`
// floor: AI services that may log prompts (gpt4free, GrexLabs, AI Horde) are skipped. Users may pick `local`.
import type { AiFeature } from '@chirag127/ai-settings';

export type MoneyAiFeatureId = 'money-explain' | 'money-wealth-explain';

export const MONEY_AI_FEATURES: readonly (AiFeature & { readonly id: MoneyAiFeatureId })[] = [
  { id: 'money-explain', label: 'Money: explain a calculator result', floor: 'no-log' },
  { id: 'money-wealth-explain', label: 'Money: explain a wealth projection', floor: 'no-log' },
];

export function moneyAiFeature(id: MoneyAiFeatureId): AiFeature {
  const feature = MONEY_AI_FEATURES.find((f) => f.id === id);
  if (!feature) throw new Error(`Unknown money AI feature "${id}"`);
  return feature;
}
