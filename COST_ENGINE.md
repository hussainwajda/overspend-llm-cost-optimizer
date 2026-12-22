# Cost Engine

How Overspend turns a workload into a recommendation. All of this is plain TypeScript in `src/lib/engine/`. No LLM is involved in any number on the results page.

## Inputs (per workload line)

Model, requests per month, average input and output tokens per request, task type, quality requirement, share of input that is a repeated prefix, and share of requests that can wait 24 hours. Validated by one Zod schema (`src/lib/workload.ts`).

## The order levers are applied in, and why

| # | Lever | What it does | Why it goes here |
|---|---|---|---|
| 1 | **Model downgrade** | Moves the whole line to the cheapest model whose quality tier meets the user's requirement for this task | The model decides every other price. Caching and batch must be priced on the model the user will actually run. |
| 2 | **Routing** | Keeps the line on its model but sends 30% of easy requests to a cheaper model | Also a model choice, so it comes before the pricing levers. It mostly helps lines that can't be downgraded (e.g. "must stay frontier"). |
| 3 | **Prompt caching** | Bills the repeated prefix at the cache-read price | Priced on the models chosen in steps 1–2, never on a model being replaced. |
| 4 | **Batch pricing** | Discounts the share of requests that can wait | Applied to whatever is left, following each provider's rule on whether batch and cache discounts stack. |
| + | **Meterline commitment** | 20% off the optimised bill (assumption given in the brief) | Shown separately, on top. It's what Meterline adds, not something the user can do alone. |

**How double counting is prevented.** Each lever's saving is measured as *cost before this lever − cost after it*, and each step starts from the previous step's cost. The savings therefore always add up exactly to *today's cost − optimised cost*. There's no way for caching savings on a model you're leaving to sneak in.

**Worked example** (the brief's support bot): 40,000 chats a month on GPT-6.3 Astra, 3,000 input tokens (70% repeated system prompt), 400 output tokens, "good enough is fine".

| Step | Monthly cost | Saving |
|---|---|---|
| Today, GPT-6.3 Astra at list price | $1,600.00 | |
| 1. Downgrade to Mistral 5 Nano | $17.40 | $1,582.60 |
| 2. Routing (nothing cheaper qualifies) | $17.40 | $0.00 |
| 3. Caching on Mistral 5 Nano | $10.41 | $6.99 |
| 4. Batch (0% can wait) | $10.41 | $0.00 |

A naive calculator that priced caching on the original model would add **$557.76** of caching savings on GPT-6.3 Astra: money the user would never see, because they're no longer on Astra. The test `prices caching on the recommended model, not on the model being replaced` checks this.

## How each cost is calculated

Everything goes through one function, `costForRequests()` in `cost.ts`:

```
fresh input  = input tokens × (1 − prefix share)           × input price
cache reads  = input tokens × prefix share × 90%           × cache-read price
cache writes = input tokens × prefix share × 10%           × cache-write price
output       = output tokens                               × output price
batch saving = (total, minus cache reads if the provider doesn't stack) × batchable share × batch discount
```

Caching only applies if the model supports it and the prefix is at least 1,024 tokens per request. Claude Haiku 5.5 prices are multiplied by 5 above 100,000 input tokens, as on Anthropic's pricing page.

## Choosing models

- **Downgrade candidates** must meet the quality requirement (see `MODEL_TIERS.md`) and be cheaper at list price. They are ranked by their cost *after* caching and batch, so a model with no prompt caching doesn't win on list price alone when the user has a long repeated prompt. We only switch if the best candidate beats the current model after caching and batch too.
- **Routing targets** must meet a requirement one level lower than the line's (frontier → good enough, good enough → cheapest that works), because only the easy requests move. Routing is only suggested if it cuts the line's final cost by at least 10%: a router is real work, and a few dollars don't pay for it.
- **Staying with your provider.** If a model from the user's current provider costs within 10% of the cheapest option, we recommend it instead. Example: nightly ticket tagging on GPT-6.3 Astra. Mistral 5 Nano is cheapest at $176/month, but OpenAI's own GPT-6 Luna is $180/month. Saving $4 isn't worth a new API key, new billing and re-testing every prompt. Both still appear in the comparison table.
- **Ties** (e.g. Claude Sonnet 5.5 and GPT-6.2 Sol have identical prices) go to the current model, then the same provider.

## Assumptions

| Assumption | Value | Source / reasoning |
|---|---|---|
| Cache hit rate | 90% of prefix tokens read, 10% written | Judgment. With steady traffic a prefix is written once per cache lifetime (5 min to 1 h) and read many times; 90% is cautious. |
| Minimum cacheable prefix | 1,024 tokens for every model | [OpenAI](https://developers.openai.com/api/docs/guides/prompt-caching): 1,024 is a strict minimum for GPT-5.6 and later. [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-caching): current models cache from 512. We use the stricter number for everyone, so caching savings are never overstated. |
| Routing share | 30% of requests | [RouteLLM (LMSYS)](https://lmsys.org/blog/2024-07-01-routellm/) kept 95% of GPT-4's quality while sending only 26% of calls to GPT-4, i.e. 74% went to the cheaper model. 30% is far below that, because we can't see the user's actual prompts and a real router needs tuning. |
| Minimum routing saving | 10% of the line's cost | Judgment. Building and tuning a router takes engineering time. |
| Provider-switch threshold | 10% | Judgment. Switching provider costs engineering time; below a 10% difference we keep the user on their provider. |
| Meterline discount | 20% off the optimised bill | Given in the brief. |
| "High savings" | over $1,000/month | Given in the brief. Meterline is shown prominently. |
| "Low savings" | under $50/month, or under 10% of the bill | $50 is from the brief. The 10% rule is judgment: a 5% saving on a big bill is rarely worth a migration. |

## Known limitations

- **Context windows aren't checked.** A cheaper model might not accept a very long prompt. The comparison table should be read with that in mind.
- **Quality is judged per task type, not per prompt.** The tiers come from public benchmarks; a user's specific prompts might behave differently. The live spot-check (bonus feature) is the fix.
- **Long-context surcharges** are only modelled for Claude Haiku 5.5. Other providers charge more for very long prompts (over 200K–272K tokens), which few workloads reach.
- **Cache storage fees** (Gemini explicit caching) and **DeepSeek off-peak pricing** aren't modelled. Both make our numbers slightly conservative.
