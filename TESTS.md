# Tests

All tests use [Vitest](https://vitest.dev) and run in Node. There are 47 tests in 8 files.

```bash
npm test                        # run everything once (this is what CI runs)
npm run test:watch              # re-run on every save
npx vitest run src/lib/engine   # run one folder
```

## Cost engine: levers and double counting

| File | Test | What it proves |
|---|---|---|
| `src/lib/engine/optimize.test.ts` | **never double-counts: lever savings add up exactly to the total saving** | For four realistic workloads, downgrade + routing + caching + batch = today − optimised, and no lever is negative |
| | **prices caching on the recommended model, not on the model being replaced** | Caching saving equals the saving on the *new* model; it is less than a tenth of what caching would "save" on the old one |
| | applies levers in a fixed order | Downgrade → routing → caching → batch |
| | routes 30% of easy requests when no cheaper model meets the requirement | Routing saving = 30% × (current − routed model cost) |
| | prefers a same-provider model when two options cost the same | Opus 5.5 → Sonnet 5.5, not the identically priced GPT-6.2 Sol |
| | adds Meterline's 20% on top of the optimised cost | Commitment discount is on the optimised bill, not today's |
| | finds nothing to save when the setup is already efficient | Honest zero; reason says "Nothing to change" |
| | shows at most three options, cheapest first | Comparison table input |
| | adds up lines and levers consistently (`buildReport`) | Report totals match the lines; annual = monthly × 12 |
| | flags big savings for Meterline and small ones honestly (`categorise`) | > $1,000 = high; < $50 or < 10% of bill = low |

## Cost engine: pricing maths

| File | Test | What it proves |
|---|---|---|
| `src/lib/engine/cost.test.ts` | reads 90% of the prefix from cache and writes 10% | Worked example: $9.00 → $5.68 on Claude Sonnet 5.5 |
| | skips caching when the prefix is shorter than 1,024 tokens | No caching savings that providers wouldn't give |
| | skips caching on a model that has no prompt caching | Qwen3.8 27B on Groq |
| | discounts the batchable share, stacking with caching where allowed | Anthropic: $5.68 → $4.26 |
| | does not discount cached reads where the provider doesn't stack | Gemini: worked example $1.65375 |
| | gives no batch saving on a provider without a batch API | DeepSeek |
| | charges Claude Haiku 5.5 five times more above 100,000 input tokens | Long-prompt pricing |
| `src/lib/engine/baseline.test.ts` | multiplies tokens by list price | Worked example: $140 |
| | scales linearly with request volume | 4x requests = 4x cost |
| | ignores caching and batch settings | "Today's cost" is list price |
| `src/lib/engine/downgrade.test.ts` | only suggests frontier models when the user must stay frontier | Quality requirement respected |
| | never includes the current model or a model at the same price | No fake $0 "savings" |
| | returns options sorted by real cost, all cheaper than today | Ranking after caching and batch |
| | ranks a model without caching below a pricier one that can cache a long prompt | List price alone doesn't decide |
| | returns nothing for an unknown model id | Bad input can't crash the engine |
| | picks the cheapest qualifying model for an easy task | Opus 5.5 → Mistral 5 Nano saves $137.45 |
| | does not downgrade agentic work to a weaker model | Hard tasks are protected |
| | returns null when already on the cheapest suitable model | Honest "nothing to save" |

## Quality tiers and price table

| File | Test | What it proves |
|---|---|---|
| `src/lib/tiers/tiers.test.ts` | 7 tests | Task adjustments, requirement mapping, unknown/unsuitable models never recommended, every model has a sourced tier |
| `src/lib/pricing/models.test.ts` | 4 tests | Unique ids, all six providers with flagship + small, sane prices, every price has a source URL and check date |

## Input validation (shared by the form and the AI intake)

| File | Test | What it proves |
|---|---|---|
| `src/lib/workload.test.ts` | accepts a valid line | Schema accepts good input |
| | rejects a model that isn't in the price table | An LLM can't invent a model |
| | rejects shares outside 0 to 1 and non-whole token counts | Out-of-range values are caught |
| `src/lib/form.test.ts` | accepts thousands separators and spaces | "40,000" works |
| | treats empty or non-numeric text as invalid | No silent zeros |
| | turns the default form line into a valid workload line | 50% → 0.5 conversion |
| | returns a friendly error on the field the user typed into | Errors land on "Repeated prefix", not an internal name |
| | rejects saved data that doesn't match the current form shape | Old or edited localStorage can't break the page |

## Checking the tests catch real bugs

Two deliberate bugs were introduced and the suite caught both:

1. Measuring every lever from today's cost (classic double counting) → 3 tests fail.
2. Ignoring the batch + cache stacking rule → the Gemini batch test fails.
