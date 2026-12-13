# oriz-money

The money category of ORIZ. Calculators live in tools, market pages live in markets.

- Tax and salary: income tax for TY 2026-27 (new vs old regime), salary in-hand, HRA, capital gains, gratuity, GST.
- Investing: SIP, step-up SIP, lumpsum, SWP, CAGR, XIRR, FIRE, goal planner.
- Savings schemes: FD, RD, PPF, EPF, NPS, Sukanya Samriddhi, NSC.
- Loans: home, car and personal loan EMI with part prepayment.
- Net worth tracker (stored only in your browser), wealth projection with Monte Carlo ranges, risk self-check.
- Glossary of money terms.

Nothing you type is uploaded. Results are educational estimates, not tax or investment advice.

## Where it lives

This repo is part of the [oriz-apps](https://github.com/chirag127/oriz-apps) umbrella, as the submodule
`apps/oriz-money`.

## Develop

```sh
pnpm install
pnpm dev          # http://localhost:3000/money/
pnpm check        # typecheck, lint, unit tests
pnpm build && pnpm check:budget && pnpm test:e2e
```

See `AGENTS.md` and `okf/` for details. MIT licensed.
