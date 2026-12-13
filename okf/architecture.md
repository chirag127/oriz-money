---
type: Reference
description: How oriz-money is built: tool registry, routes, calculator engine, shell and static hosting.
tags: [architecture, nextjs, cloudflare]
generated:
  by: claude
  at: 2026-12-11
---

# Architecture

## Location

- Submodule `apps/oriz-money` of the `oriz-apps` umbrella (moved there on 2026-12-11 from
  `repos/own/public/oriz-money`). Local path: `C:/ws/repos/own/public/oriz-apps/apps/oriz-money`.
- No script or config reaches outside the repo. Kit packages come from `vendor/*.tgz`; refresh them from
  `C:/ws/repos/own/public/oriz-kit/.tarballs` (relative: `../../../oriz-kit/.tarballs`).

## Folders

- `lib/finance/`: calculator engine. `formulas/` holds the pure math, `calculators.ts` the field configs for the
  21 calculators ported from `oriz-in`, `extra.ts` the new NSC, capital gains, salary in-hand and FIRE calculators,
  `registry.ts` one lookup for all of them, `rules.ts` the statutory rates with sources.
- `lib/networth/`: net worth types, analysis and CRUD (from `oriz-networth`).
- `lib/wealth/`: projection, Monte Carlo and risk questionnaire (from `oriz-portfolio-lab`).
- `lib/tools.ts`: the registry of all 28 tools, their sidebar group and kind.
- `lib/content.ts`: hand-written how-to steps and FAQs per tool (also JSON-LD).
- `lib/explain.ts`: no-AI template sentences built from computed numbers.
- `lib/glossary.ts`: hand-written glossary.
- `components/shell/`: kit shell wrapper, sidebar from the registry, `ToolPage` frame with SEO JSON-LD.
- `components/tools/`: `CalculatorTool` (renders any calculator config), net worth, projection, risk, glossary,
  and the lazy AI panel in `ai/`.

## Routes

- `app/[slug]/`: every `kind: 'calculator'` tool (24 pages).
- `app/net-worth/`, `app/wealth-projection/`, `app/risk-profile/`, `app/glossary/`: separate static routes.
- `app/page.tsx` home, `app/privacy/`, `app/not-found.tsx`, `app/sitemap.ts`.

## Build and hosting

- `next build` writes `out/`. `scripts/postbuild.ts` flattens RSC segment files and fails on any bare `/_next/` URL.
- Worker `oriz-money` serves `out/` with `assets.base_path: "/money"` and no script.
- CI (`.github/workflows/ci.yml`) runs typecheck, lint, unit tests, build, budget, file count and e2e with axe.
  Deploy (`deploy.yml`) runs the checks and `wrangler deploy` with the `CLOUDFLARE_API_TOKEN` and
  `CLOUDFLARE_ACCOUNT_ID` repo secrets.
