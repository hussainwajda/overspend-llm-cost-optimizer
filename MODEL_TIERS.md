# Model Tiers

How the cost engine decides which cheaper models are "good enough" for each task. The same data lives in code at `src/lib/tiers/tiers.ts`.

## The method

**Step 1 — one base tier per model, from a public benchmark.**
We use the [Artificial Analysis Intelligence Index](https://artificialanalysis.ai/leaderboards/models) (checked 2026-12-19), because it scores most current models from every provider on the same set of evaluations. Where a model has several reasoning-effort variants, we used the score shown on the leaderboard (usually its "Max" setting).

| Base tier | Intelligence Index |
|---|---|
| frontier | 52 or higher |
| strong | 33 to 51 |
| basic | below 33 |

The cut-offs sit at natural gaps in the scores: the top group (52–62) is clearly separated from the next model (47), and the lowest group (24) from the next (33).

**Step 2 — adjust for the task.**

| Task type | Adjustment | Why |
|---|---|---|
| Classification / extraction | one tier up | Short, well-defined outputs. Smaller models get these right about as often as frontier models, so paying for frontier buys little. |
| Summarisation | one tier up | Same reasoning: the input contains the answer; the model only has to compress it. |
| Chat | no change | General ability matters, which is what the index measures. |
| RAG / Q&A | no change | Answers come from retrieved context, but the model still has to reason over it. |
| Code generation | one tier down (frontier stays frontier) | Small errors break code; quality gaps between models are larger here. |
| Agentic / multi-step | one tier down (frontier stays frontier) | Errors compound over many steps. A basic model becomes **unsuitable**. |

**Step 3 — match the user's requirement.**

| User picks | Minimum tier |
|---|---|
| Must stay frontier | frontier |
| Good enough is fine | strong |
| Cheapest that works | basic (never "unsuitable") |

## Tiers per task type

| Model | Base tier | Chat | Classification / extraction | Summarisation | Code generation | RAG / Q&A | Agentic / multi-step | Evidence |
|---|---|---|---|---|---|---|---|---|
| GPT-6.3 Astra | frontier | frontier | frontier | frontier | frontier | frontier | frontier | AA Intelligence Index 61 ([source](https://artificialanalysis.ai/leaderboards/models)) |
| GPT-6.2 Sol | frontier | frontier | frontier | frontier | frontier | frontier | frontier | AA Intelligence Index 54 ([source](https://artificialanalysis.ai/leaderboards/models)) |
| GPT-6.1 Terra | strong | strong | frontier | frontier | basic | strong | basic | AA Intelligence Index 47 ([source](https://artificialanalysis.ai/leaderboards/models)) |
| GPT-6 Luna | basic | basic | strong | strong | unsuitable | basic | unsuitable | AA Intelligence Index 24 ([source](https://artificialanalysis.ai/leaderboards/models)) |
| Claude Fable 5.2 | frontier | frontier | frontier | frontier | frontier | frontier | frontier | AA Intelligence Index 62 ([source](https://artificialanalysis.ai/leaderboards/models)) |
| Claude Opus 5.5 | frontier | frontier | frontier | frontier | frontier | frontier | frontier | AA Intelligence Index 55 ([source](https://artificialanalysis.ai/leaderboards/models)) |
| Claude Sonnet 5.5 | frontier | frontier | frontier | frontier | frontier | frontier | frontier | AA Intelligence Index 52 ([source](https://artificialanalysis.ai/leaderboards/models)) |
| Claude Haiku 5.5 | strong | strong | frontier | frontier | basic | strong | basic | AA Intelligence Index 34 ([source](https://artificialanalysis.ai/leaderboards/models)) |
| Gemini 4 Argon | frontier | frontier | frontier | frontier | frontier | frontier | frontier | Google: "Our flagship reasoning model" *(judgment)* ([source](https://ai.google.dev/gemini-api/docs/pricing)) |
| Gemini 3.8 Flash | strong | strong | frontier | frontier | basic | strong | basic | Google: "Our most intelligent Flash model" *(judgment)* ([source](https://ai.google.dev/gemini-api/docs/pricing)) |
| Gemini 3.5 Flash-Lite | basic | basic | strong | strong | unsuitable | basic | unsuitable | Google: "A cost-efficient model, optimized for high-volume agentic tasks" *(judgment)* ([source](https://ai.google.dev/gemini-api/docs/pricing)) |
| Mistral Large 4 | basic | basic | strong | strong | unsuitable | basic | unsuitable | AA Intelligence Index 24 ([source](https://artificialanalysis.ai/leaderboards/models)) |
| Mistral 5 Flash | strong | strong | frontier | frontier | basic | strong | basic | AA Intelligence Index 37 ([source](https://artificialanalysis.ai/leaderboards/models)) |
| Mistral 5 Nano | strong | strong | frontier | frontier | basic | strong | basic | AA Intelligence Index 33 ([source](https://artificialanalysis.ai/leaderboards/models)) |
| DeepSeek V4 Pro | strong | strong | frontier | frontier | basic | strong | basic | Not scored on AA; DeepSeek's flagship, placed no lower than V4.1 Flash *(judgment)* ([source](https://api-docs.deepseek.com/quick_start/pricing)) |
| DeepSeek V4.1 Flash | strong | strong | frontier | frontier | basic | strong | basic | AA Intelligence Index 38 ([source](https://artificialanalysis.ai/leaderboards/models)) |
| gpt-oss-120b (Groq) | basic | basic | strong | strong | unsuitable | basic | unsuitable | Not scored on AA; older open-weight model *(judgment)* ([source](https://console.groq.com/docs/models)) |
| Qwen3.8 27B (Groq) | basic | basic | strong | strong | unsuitable | basic | unsuitable | Not scored on AA; 27B preview model *(judgment)* ([source](https://console.groq.com/docs/models)) |
| gpt-oss-20b (Groq) | basic | basic | strong | strong | unsuitable | basic | unsuitable | Not scored on AA; smallest open-weight model *(judgment)* ([source](https://console.groq.com/docs/models)) |

## Where we had to use judgment

- **Google, DeepSeek V4 Pro and the Groq open-weight models were not yet scored** on the Artificial Analysis leaderboard when checked. Gemini models are placed from Google's own descriptions (flagship → frontier, Flash → strong, Flash-Lite → basic). DeepSeek V4 Pro is placed at the same tier as V4.1 Flash (index 38), since a provider's flagship is very unlikely to score below its small model. The Groq models are placed at basic, the conservative choice for unscored models. These rows are marked *(judgment)* above and should be replaced with benchmark scores as they appear.
- **Mistral Large 4 scores lower (24) than Mistral 5 Nano (33).** Large 4 is the older generation; we follow the benchmark rather than the model name.
- **The task adjustments are judgment, not a benchmark.** They follow the common pattern that small models close most of the gap on short, constrained tasks and fall furthest behind on long, multi-step ones. They are deliberately simple (one step up or down) so a user can see exactly why a model was or wasn't recommended.
- **The index is one number.** A model can be stronger at code than its overall score suggests. A per-task benchmark (e.g. a coding leaderboard for code) would be more precise and is the next improvement.
