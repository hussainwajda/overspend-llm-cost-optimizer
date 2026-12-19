# LLM Cost Optimizer (working name)

A free web app that shows teams what their LLM API workload costs today, which cheaper models would do the same job, and how much they could save each month.

> Work in progress. Full README (screenshots, demo video, decisions) comes at the end of the week.

## Quick start

```bash
npm install
cp .env.example .env.local   # then fill in your own values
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
