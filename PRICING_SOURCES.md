# Pricing Sources

Every price used by the cost engine, with the official page it came from and the date it was checked.
All prices are US dollars per 1 million tokens, standard (non-batch) tier, short-context prompts.
The same numbers live in code at `src/lib/pricing/models.ts`.

## OpenAI
- GPT-6.3 Astra (`gpt-6.3-astra`): input $8 / output $40 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- GPT-6.2 Sol (`gpt-6.2-sol`): input $2 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- GPT-6.1 Terra (`gpt-6.1-terra`): input $1 / output $5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- GPT-6 Luna (`gpt-6-luna`): input $0.1 / output $0.5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- Prompt caching (GPT-6.3 Astra): write $10 / read $0.4 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- Prompt caching (GPT-6.2 Sol): write $2.5 / read $0.1 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- Prompt caching (GPT-6.1 Terra): write $1.25 / read $0.05 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- Prompt caching (GPT-6 Luna): write $0.125 / read $0.01 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19

## Anthropic
- Claude Fable 5.2 (`claude-fable-5-2`): input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Opus 5.5 (`claude-opus-5-5`): input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Sonnet 5.5 (`claude-sonnet-5-5`): input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Haiku 5.5 (`claude-haiku-5-5`): input $0.1 / output $0.5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Prompt caching (Claude Fable 5.2): write $10 / read $0.2 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Prompt caching (Claude Opus 5.5): write $5 / read $0.2 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Prompt caching (Claude Sonnet 5.5): write $2.5 / read $0.1 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Prompt caching (Claude Haiku 5.5): write $0.125 / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19

## Google Gemini
- Gemini 4 Argon (`gemini-4-argon`): input $4 / output $20 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Gemini 3.8 Flash (`gemini-3.8-flash`): input $0.75 / output $3.75 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`): input $0.3 / output $2.5 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Prompt caching (Gemini 4 Argon): write $4 / read $0.2 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Prompt caching (Gemini 3.8 Flash): write $0.75 / read $0.075 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Prompt caching (Gemini 3.5 Flash-Lite): write $0.3 / read $0.03 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19

## Mistral
- Mistral Large 4 (`mistral-large-4`): input $0.7 / output $2.1 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
- Mistral 5 Flash (`mistral-5-flash`): input $0.21 / output $0.6 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
- Mistral 5 Nano (`mistral-5-nano`): input $0.105 / output $0.3 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
- Prompt caching (Mistral Large 4): write $0.7 / read $0.07 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
- Prompt caching (Mistral 5 Flash): write $0.21 / read $0.025 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
- Prompt caching (Mistral 5 Nano): write $0.105 / read $0.0125 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19

## DeepSeek
- DeepSeek V4 Pro (`deepseek-v4-pro`): input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-19
- DeepSeek V4.1 Flash (`deepseek-flash`): input $0.3 / output $1.2 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-19
- Prompt caching (DeepSeek V4 Pro): write $1.32 / read $0.044 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-19
- Prompt caching (DeepSeek V4.1 Flash): write $0.3 / read $0.006 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-19

## Groq (open-weight)
- gpt-oss-120b (Groq) (`openai/gpt-oss-120b`): input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-19
- Qwen3.8 27B (Groq) (`qwen/qwen3.8-27b`): input $0.8 / output $4 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-19
- gpt-oss-20b (Groq) (`openai/gpt-oss-20b`): input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-19
- Prompt caching (gpt-oss-120b (Groq)): write $0.33 / read $0.165 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-19
- Prompt caching (Qwen3.8 27B (Groq)): not available — https://console.groq.com/docs/models — checked 2026-12-19
- Prompt caching (gpt-oss-20b (Groq)): write $0.17 / read $0.085 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-19

## Batch pricing

- OpenAI: 50% off input, cached input and output — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- Anthropic: 50% off input and output; stacks with prompt caching — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Google Gemini: 50% off input and output; cached tokens in batch are billed at the standard cache price — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Mistral: 50% off — https://docs.mistral.ai/capabilities/batch — checked 2026-12-19
- DeepSeek: no batch API listed — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-19
- Groq: 50% off for gpt-oss models; does not stack with prompt caching; Qwen3.8 27B not supported — https://console.groq.com/docs/batch — checked 2026-12-19

## Notes and assumptions

- **Cache write = input price** where the provider caches automatically and charges nothing extra to write (Google, Mistral, DeepSeek, Groq). Anthropic charges 1.25x input for a 5-minute cache write; OpenAI's GPT-6 models list a 1.25x write price for the 30-minute cache.
- **Google cache storage fees are ignored.** Gemini also bills explicit-cache storage per hour; the engine assumes implicit caching, which has no storage fee.
- **Gemini 3.8 Flash price changes on 2027-01-01** to $1.50 input / $7.50 output. The engine uses the current price.
- **Claude Haiku 5.5** is priced for prompts up to 100,000 tokens. Longer prompts cost 5x ($0.50 input / $2.50 output); the engine applies this automatically.
- **DeepSeek uses peak-hour prices.** Off-peak is 50% cheaper. Using peak prices means we never overstate savings from switching to DeepSeek.
- **Groq Llama models are "Contact sales"** on Groq's models page, so the open-weight provider is covered with the publicly priced gpt-oss and Qwen models instead.
- **Mistral batch + cache stacking is not documented**, so the engine assumes it does not stack.
- **Long-context surcharges** (e.g. prompts over 200K or 272K tokens) are not modelled. The form caps average input at 2M tokens, but realistic workloads sit far below the surcharge thresholds.
