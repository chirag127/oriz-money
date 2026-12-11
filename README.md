# Oriz Money

Free India money calculators that run in your browser, at [oriz.in/money](https://oriz.in/money/).

- Tax and salary: income tax for TY 2026-27 (new vs old regime), salary in-hand, HRA, capital gains, TDS on salary,
  gratuity, leave encashment, GST.
- Investing: SIP, step-up SIP, lumpsum, SWP, CAGR, XIRR, FIRE, goal planner.
- Savings schemes: FD, RD, PPF, EPF, NPS, Sukanya Samriddhi, NSC, compound interest, savings goal.
- Loans: home, car and personal loan EMI with part prepayment, loan eligibility (FOIR and LTV), loan comparison,
  prepayment impact.
- Net worth tracker (stored only in your browser), wealth projection with Monte Carlo ranges, risk self-check.
- Glossary of money terms.

Nothing you type is uploaded. Results are educational estimates, not tax or investment advice.

## Develop

```sh
pnpm install
pnpm dev          # http://localhost:3000/money/
pnpm check        # typecheck, lint, unit tests
pnpm build && pnpm check:budget && pnpm test:e2e
```

See `AGENTS.md` and `okf/` for details. MIT licensed.
