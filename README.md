# Overspend

**Find out how much you're overpaying for LLM APIs.**

Overspend is a free tool for engineers and founders whose LLM bill keeps growing. Describe your workload and it shows which cheaper models would do the same job, which pricing levers (caching, batch, routing) you're missing, and what it all adds up to over a year.

> Built for the Credex Web Development Intern assignment (Round 1). Meterline is the fictional company from the brief.
> Work in progress: screenshots, demo video, live URL and the Decisions section come at the end of the week.

## Quick start

```bash
npm install
cp .env.example .env.local   # then fill in your own values
# run supabase/schema.sql once in your Supabase project's SQL editor
npm run dev                  # http://localhost:3000
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check, no output files |
| `npm test` | Run all tests once (Vitest) |
| `npm run test:watch` | Re-run tests on every save |

## Docs

| File | What's in it |
|---|---|
| [COST_ENGINE.md](COST_ENGINE.md) | Lever order, formulas, assumptions and a worked example |
| [PRICING_SOURCES.md](PRICING_SOURCES.md) | Every price, its official source and the date it was checked |
| [MODEL_TIERS.md](MODEL_TIERS.md) | Quality tiers per task type, with sources and judgment calls |
| [PROMPTS.md](PROMPTS.md) | The AI intake prompt, why each rule exists, and its test log |
| [TESTS.md](TESTS.md) | Every automated test and how to run it |
| [supabase/schema.sql](supabase/schema.sql) | Database tables (intake requests, reports, leads); run in the Supabase SQL editor |
