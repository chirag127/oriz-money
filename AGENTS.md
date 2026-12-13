# Oriz Money: agent instructions

Free India money calculators at `oriz.in/money/`. Everything runs in the browser. Nothing a user types is uploaded.
Read `okf/index.md` first.

## Location

- This repo (`chirag127/oriz-money`) is a Git submodule of the `oriz-apps` umbrella, at
  `C:/ws/repos/own/public/oriz-apps/apps/oriz-money` (umbrella path `apps/oriz-money`).
- Commit and push here first, then bump the pointer in `oriz-apps`.
- The repo is self-contained: kit tarballs are copied into `vendor/`. The kit's own build output lives at
  `C:/ws/repos/own/public/oriz-kit/.tarballs` (from here: `../../../oriz-kit/.tarballs`).

## Stack

- Next.js 16.5.1 App Router, `output: 'export'`, `basePath: '/money'`, `trailingSlash: true`, webpack build.
- React 19, Tailwind 4, shadcn-style components on Base UI (`components/ui/`), lucide icons.
- Shell, SEO, ads, AI chain and AI settings come from oriz-kit tarballs in `vendor/` (`file:` dependencies).
- Money math uses `decimal.js`. Charts use `recharts`, loaded lazily on the wealth projection page only.
- Hosted as a Cloudflare Worker with static assets only (`wrangler.jsonc`): no `main`, `run_worker_first: false`,
  `not_found_handling: "404-page"`, `assets.base_path: "/money"`. Previews go to workers.dev only.

## Commands

| Job | Command | Healthy output (tail) |
| --- | --- | --- |
| Type-check | `pnpm typecheck` | no output, exit 0 |
| Lint | `pnpm lint` | `Checked N files ... No fixes applied.` |
| Unit tests | `pnpm test` | `Test Files  N passed (N)` |
| Build | `pnpm build` | `postbuild: verified all assets prefixed with /money/_next/.` |
| JS budget | `pnpm check:budget` | `Budget OK (limit 220 KB gzip per page, N pages)` |
| File count | `pnpm check:files` | `File count OK: N files ... (limit 19000).` |
| End-to-end + axe | `pnpm test:e2e` | `N passed` |
| Local preview | `pnpm preview` | serves `out/` at `http://127.0.0.1:4331/money/` |

Run `pnpm build` before `check:budget`, `check:files` and `test:e2e`.

## Rules

- YMYL: calculators compute; text only explains computed numbers. No advice, no product picks.
- "What this means" sentences come from `lib/explain.ts` templates, never from AI.
- The optional AI panel (`components/tools/ai/`) only explains numbers on the page. It is lazy-loaded, has no ads,
  and is not shown on the net worth tracker (personal data).
- Every statutory rate lives in `lib/finance/rules.ts` or `lib/finance/extra.ts` with its official source and date.
- Every tool needs help text in `lib/content.ts` (3 steps, 2 or more FAQs). A unit test enforces it.
- Do not add oriz.in routes in `wrangler.jsonc`. The Finalize stage of the oriz.in build does that.
