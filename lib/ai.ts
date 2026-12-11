'use client';

import { type AiSettingsStore, createAiSettingsStore, createSettingsClient } from '@chirag127/ai-settings';
import type { AiClient } from '@chirag127/oz-ai';

export const YMYL_AI_DISCLAIMER =
  'Educational explanation only, not tax, legal or investment advice. The AI only explains the numbers shown above and can make mistakes. Check official sources or a qualified adviser before you act.';

let sharedStore: AiSettingsStore | null = null;
let sharedClient: (AiClient & { dispose(): void }) | null = null;

/** The AI settings saved on this device (provider order, keys, privacy per feature). */
export function getMoneyAiStore(): AiSettingsStore {
  sharedStore ??= createAiSettingsStore();
  return sharedStore;
}

/** One oz-ai client that follows the settings store: the default chain unless the user changed it. */
export function getMoneyAiClient(): AiClient {
  sharedClient ??= createSettingsClient(getMoneyAiStore());
  return sharedClient;
}
