import { describe, expect, it } from 'vitest';
import { MONEY_AI_FEATURES, moneyAiFeature } from '@/lib/ai-features';

describe('money AI features', () => {
  it('gives every feature a unique id the settings store accepts', () => {
    const ids = MONEY_AI_FEATURES.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[\w.-]{1,64}$/);
  });

  it('never lets money details go to services that may log prompts', () => {
    for (const f of MONEY_AI_FEATURES) expect(['no-log', 'local']).toContain(f.floor);
  });

  it('throws for an unknown feature', () => {
    expect(() => moneyAiFeature('nope' as never)).toThrow('Unknown money AI feature');
  });
});
