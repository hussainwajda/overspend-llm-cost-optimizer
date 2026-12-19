// Every assumption the cost engine makes, in one place.
// Each one is explained (with sources) in COST_ENGINE.md.

// Of the repeated prefix tokens, how many are read from cache (cheap)
// versus written to it (normal or higher price). With steady traffic a prefix
// is written once per cache lifetime and then read many times; 90% is a
// deliberately cautious figure.
export const CACHE_HIT_RATE = 0.9;

// Providers won't cache a prefix shorter than this. OpenAI's minimum is
// 1,024 tokens; Anthropic's current models cache from 512. We use 1,024 for
// everyone so we never claim caching savings that might not happen.
export const MIN_CACHEABLE_PREFIX_TOKENS = 1024;

// Share of a line's requests we assume are "easy" enough to send to a
// cheaper model. RouteLLM kept 95% of GPT-4 quality while routing 74% of
// calls to a cheaper model; 30% is far below that on purpose.
export const ROUTING_SHARE = 0.3;

// Meterline's committed-capacity discount, applied to the optimised bill.
// The brief tells us to assume a flat 20% off list price.
export const COMMITMENT_DISCOUNT = 0.2;

// Report categories (monthly savings, US dollars).
export const HIGH_SAVINGS_THRESHOLD = 1000; // show Meterline prominently
export const LOW_SAVINGS_THRESHOLD = 50; // say honestly there's little to save
export const LOW_SAVINGS_PERCENT = 0.1; // ...or when savings are under 10% of the bill
