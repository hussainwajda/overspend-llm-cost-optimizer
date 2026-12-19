# Tests

All tests use [Vitest](https://vitest.dev) and run in Node.

```bash
npm test             # run everything once (this is what CI runs)
npm run test:watch   # re-run on every save
npx vitest run src/lib/engine   # run one folder
```

## Cost engine

| File | Test | What it proves |
|---|---|---|
| `src/lib/engine/baseline.test.ts` | multiplies tokens by list price | Today's cost is calculated correctly (worked example: $140) |
| | scales linearly with request volume | 4x the requests = 4x the cost |
| | ignores caching and batch settings | "Today's cost" is list price; levers are applied later, never twice |
| `src/lib/engine/downgrade.test.ts` | only suggests frontier models when the user must stay frontier | The quality requirement is respected |
| | never includes the current model or a model at the same price | No fake "savings" of $0 |
| | returns options sorted cheapest first, all cheaper than today | Ordering and positive savings |
| | returns nothing for an unknown model id | Bad input can't crash the engine |
| | picks the cheapest qualifying model for an easy task | Worked example: Opus 5.5 → Mistral 5 Nano saves $137.45 |
| | does not downgrade agentic work to a weaker model | Hard tasks are protected |
| | returns null when already on the cheapest suitable model | Honest "nothing to save" case |

## Quality tiers

| File | Test | What it proves |
|---|---|---|
| `src/lib/tiers/tiers.test.ts` | keeps a frontier model frontier on hard tasks | Task adjustment rule |
| | moves a strong model down on hard tasks and up on easy tasks | Task adjustment rule |
| | marks basic models unsuitable for agentic work | Unsafe downgrades are blocked |
| | treats an unknown model as unsuitable | Unknown models are never recommended |
| | maps each quality requirement to a minimum tier | Requirement mapping |
| | never lets an unsuitable model meet even the cheapest requirement | "Cheapest that works" still has to work |
| | has a tier and a source for every priced model | No model without evidence |

## Price table

| File | Test | What it proves |
|---|---|---|
| `src/lib/pricing/models.test.ts` | has unique model ids | No duplicate rows |
| | covers all six providers with a flagship and a small model each | Brief requirement |
| | has positive prices, with cache reads cheaper than normal input | Guards against typos when updating prices |
| | traces every price to an https source with a check date | Every price is sourced |

## Input validation (shared by the form and the AI intake)

| File | Test | What it proves |
|---|---|---|
| `src/lib/workload.test.ts` | accepts a valid line | Schema accepts good input |
| | rejects a model that isn't in the price table | An LLM can't invent a model |
| | rejects shares outside 0 to 1 and non-whole token counts | Out-of-range values are caught |
