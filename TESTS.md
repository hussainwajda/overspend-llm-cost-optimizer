# Tests

All tests use [Vitest](https://vitest.dev) and run in Node. There are 104 tests in 18 files. None of them call a real API, database or email service: the AI intake, reports and leads are tested with fakes and in-memory stores, so tests are free, fast and run in CI without keys.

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
| | doesn't suggest routing for a small saving (under 10% of the line) | Tagging on GPT-6 Luna isn't routed to Mistral for under $3 |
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
| | stays with the current provider when its option is within 10% of the cheapest | Tagging on GPT-6.3 Astra → GPT-6 Luna ($180), not Mistral 5 Nano ($176) |
| | does recommend switching provider when the saving is bigger than 10% | Opus 5.5 → Mistral 5 Nano, because Haiku 5.5 costs 37% more |
| | returns nothing for an unknown model id | Bad input can't crash the engine |
| | picks the cheapest qualifying model for an easy task | Opus 5.5 → Mistral 5 Nano saves $137.45 |
| | does not downgrade agentic work to a weaker model | Hard tasks are protected |
| | returns null when already on the cheapest suitable model | Honest "nothing to save" |

## Quality tiers and price table

| File | Test | What it proves |
|---|---|---|
| `src/lib/tiers/tiers.test.ts` | 7 tests | Task adjustments, requirement mapping, unknown/unsuitable models never recommended, every model has a sourced tier |
| `src/lib/pricing/models.test.ts` | 4 tests | Unique ids, all six providers with flagship + small, sane prices, every price has a source URL and check date |

## AI intake: LLM output validation and fallback

| File | Test | What it proves |
|---|---|---|
| `src/lib/intake/parse.test.ts` | turns valid model output into workload lines, converting percents to shares | Happy path; "AI guess" fields carried through |
| | **rejects output that isn't JSON (falls back to the form)** | Chatty or broken model output can't reach the engine |
| | **rejects JSON in the wrong shape** | Wrong top-level structure is caught |
| | **skips a workload with an invented model or impossible numbers, keeps the rest** | One bad line doesn't sink the others; skipped count reported |
| | drops unknown names from inferredFields and rounds fractional counts | Tidy, predictable output |
| | **converts per-day, per-week and per-hour counts to per month in code, not in the model** | "2,000 transcripts every night" = 60,000/month. The live model once returned 2,000 here, so v2 of the prompt only copies the count and period |
| | drops a workload with a period we don't know | Only hour, day, week and month are accepted |
| `src/lib/intake/handle.test.ts` | returns reviewed-ready workloads and records the real cost | Cost recorded from real token usage ($0.00525 worked example) |
| | rejects descriptions that are too short or too long without calling the model | No money spent on bad input |
| | **rate-limits one visitor after the hourly limit, without affecting others** | Per-IP limit |
| | **stops calling the model once today's spend would pass the daily cap** | Spend cap, checked before the call |
| | **lets a burst of parallel requests through only up to the cap** | 20 simultaneous requests, room for 3: exactly 3 model calls. The handler reserves in one step and never checks-then-inserts itself |
| | **falls back to the form when the model times out, keeping the cost estimate** | Timeout fallback; budget stays conservative |
| | falls back to the form when the model returns unusable output | Invalid output fallback |
| | says so honestly when the description has no workload in it | No invented workloads |
| | **fails closed when the database is down** | No limits means no AI call |
| | uses flagship prices for a model missing from the price table | The cap stays safe if `GEMINI_MODEL` changes |
| `src/lib/intake/gemini.test.ts` | asks for JSON output with our schema and sends the key in a header, not the URL | Request shape; key never in URLs or logs |
| | ignores thought parts and throws when no answer text comes back | Empty answers are errors |
| | turns an HTTP error into a GeminiError with the status | Provider errors are handled |
| | puts the user's text in the user turn and the rules in the system instruction | Injection defence: rules and data are separated |
| `src/lib/abuse/ip.test.ts` | 3 tests | Client IP from proxy headers; only salted hashes are stored |

## Saved reports, leads and email

| File | Test | What it proves |
|---|---|---|
| `src/lib/reports/handle.test.ts` | saves validated lines and returns the slug | Happy path for share links |
| | rejects lines the form would reject (unknown model, 11 lines, missing body) | The server re-checks everything the browser sends |
| | **rate-limits report creation per IP** | Per-IP limit on saving reports |
| | tries a new slug if the first one is already taken | A duplicate slug can't break saving |
| | stores the lead, emails the report link and marks it sent | Lead capture happy path; idempotency key per lead |
| | **never puts the company name in the email** | Nothing the visitor typed is sent from our domain |
| | **silently ignores a bot that fills in the hidden honeypot field** | Bot protection: nothing stored, nothing sent |
| | **rate-limits signups per IP** | Per-IP limit on the lead form |
| | refuses a lead for a report that doesn't exist | No orphan leads |
| | **keeps the lead when the email fails, and says the email wasn't sent** | Email outage doesn't lose leads |
| | only records a call request on report emails, not price alerts | The Meterline call opt-in only counts where it was offered |
| | **sends one address at most 3 emails a day, however many IPs ask** | The lead form can't be used to flood a stranger's inbox |
| | rejects a bad email address or an invalid slug | Input validation |
| `src/lib/reports/slug.test.ts` | 3 tests | 12-character URL-safe ids, no repeats in 10,000, bad slugs rejected |
| `src/lib/leads/schema.test.ts` | 3 tests | Only email required; empty boxes are "not given"; only the form's roles and spend bands |
| `src/lib/email/email.test.ts` | 4 tests | Subject shows the annual saving; honest subject for low savings; call note only when asked; Resend request has a Bearer key and idempotency key and errors throw |
| `src/lib/abuse/body.test.ts` | 4 tests | Oversized request bodies are refused unread, even with a lying content-length; bodies not sent as JSON (how another site's form would post) are refused |
| `src/lib/db/errors.test.ts` | 1 test | Supabase errors keep their code and message in logs instead of printing `[object Object]` |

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
| | shows AI-read values in the form and survives a round trip back to the same line | Intake → form → engine gives back the same numbers |
| | still loads lines saved before names and AI guesses existed | Saved forms from earlier versions keep working |
| | rejects saved data that doesn't match the current form shape | Old or edited localStorage can't break the page |

## Checking the tests catch real bugs

Two deliberate bugs were introduced and the suite caught both:

1. Measuring every lever from today's cost (classic double counting) → 3 tests fail.
2. Ignoring the batch + cache stacking rule → the Gemini batch test fails.

## Checks outside the unit tests (Day 5 security pass)

These need a running build or a real Postgres, so they aren't in CI. They're described in ARCHITECTURE.md ("How it was tested").

| Check | Result |
|---|---|
| Spend cap against a real Postgres: 400 simultaneous reservations, $2 cap | Old two-step code let all 400 through ($6.96); `reserve_intake_request()` let 114 through ($1.98) |
| The same through the app's own code path (handler → Supabase client → SQL function), 150 parallel requests | Exactly the calls the cap allowed reached the model; the rest got `cap_reached` |
| `supabase/schema.sql` run twice on a fresh Postgres | No errors; public roles can't call the cap function |
| 28 attack checks against the production build | All handled (headers, content type, CORS, sizes, bad values, injection, HTML in labels, personal data on the public page, error leakage, rate limits) |
| Secret scan of the build output with marker values for every key | No secret value in any client or server build file |

