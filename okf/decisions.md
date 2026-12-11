---
type: Reference
description: Decisions behind oriz-money (migration, no-AI templates, AI scope, JS budget, rates and sources).
tags: [decisions, ymyl, budget, migration]
generated:
  by: claude
  at: 2026-12-11
---

# Decisions

## Migration from old repos (2026-12-11)

- Calculator engine and tests: copied from `oriz-in/src/tools/finance` (21 calculators with TY 2026-27 rules).
  The credit card rewards calculator was left out: it belongs to the cards app.
- `oriz-finance` (Astro) had only a SIP calculator live; its catalogue is covered by the engine above.
- `oriz-networth`: types, analysis, CRUD, sample data and tests moved to `lib/networth/`. The AMFI NAV scraper and
  CAS import script were not moved (they need a server or CI job; see "Not done" in the build report).
- `oriz-portfolio-lab`: projection, Monte Carlo and questionnaire moved to `lib/wealth/`. The optimizer and its fund
  list with forward return guesses were not moved: picking funds conflicts with the YMYL "explain only" rule.

## No-AI explanations (round 21)

- "What this means" text is built by templates in `lib/explain.ts` from numbers the engine computed.
- The optional AI follow-up uses `@chirag127/oz-ai` through `@chirag127/ai-settings` `<AiAssist>`. The prompt allows
  only explaining the numbers on the page and forbids advice and new numbers. A disclaimer sits under it.
- The net worth tracker has no AI at all (personal data, privacy floor).
- Kit move to oz-ai 3.0.0 (2026-12-11): the two AI features are listed in `lib/ai-features.ts`
  (`money-explain`, `money-wealth-explain`). Both have the `no-log` floor because calculator inputs are money
  details. That skips gpt4free, GrexLabs and AI Horde, so the chain starts at Pollinations. `AiExplain` takes the
  stricter of the user's per-feature choice and the floor through `privacyFor`. The app renders no settings panel;
  the shared page `oriz.in/settings/` should pass `MONEY_AI_FEATURES` as `features`.

## JS budget split (2026-12-11)

- One `[slug]` route for every tool pulled all tool UIs into one chunk: 223 KB gzip, over the 220 KB budget.
- Non-calculator tools got their own static routes. Pages now measure 169.5 to 207.6 KB.
- `scripts/check-budget.ts` decodes `%5Bslug%5D` URLs to find `[slug]` chunk files on disk.

## Rates added in this repo (checked 2026-12-11)

- NSC 7.7% for Q3 FY 2026-27, Department of Posts order from 1 Oct 2026 [LIKELY, via search of the official PDF].
- Capital gains: listed equity STCG 20%, LTCG 12.5% above Rs 1.25 lakh after 12 months; other assets 12.5% without
  indexation after 24 months [LIKELY, incometaxindia.gov.in sale-of-shares page via search].
- Salary in-hand uses PF 12% on the Rs 15,000 wage ceiling and gratuity at 4.81% of basic (common payroll practice).
