import type { ModelSize, Provider } from "@/lib/types";

// One row per model. All prices are US dollars per 1 million tokens,
// taken from each provider's official pricing page (see PRICING_SOURCES.md).
export type ModelPrice = {
  id: string; // the model id you send to the provider's API
  name: string; // human-readable name for the UI
  provider: Provider;
  size: ModelSize;
  inputPerM: number; // normal (uncached) input
  outputPerM: number;
  // Price to read a cached prefix. null = this model has no prompt caching.
  cachedInputPerM: number | null;
  // Price to write a prefix into the cache. Equals inputPerM when the
  // provider charges nothing extra for writing (automatic caching).
  cacheWritePerM: number;
  // Batch discount as a fraction: 0.5 = 50% off. 0 = no batch API.
  batchDiscount: number;
  // true when the batch discount also applies on top of cached-input prices.
  batchStacksWithCache: boolean;
  sourceUrl: string;
  checkedOn: string; // YYYY-MM-DD
  note?: string;
  // Some models charge more for very long prompts. Above `aboveTokens` input
  // tokens per request, every price is multiplied by `priceMultiplier`.
  longPrompt?: { aboveTokens: number; priceMultiplier: number };
};

const CHECKED_ON = "2026-12-19";

const OPENAI_URL = "https://developers.openai.com/api/docs/pricing";
const ANTHROPIC_URL = "https://platform.claude.com/docs/en/about-claude/pricing";
const GOOGLE_URL = "https://ai.google.dev/gemini-api/docs/pricing";
const MISTRAL_URL = "https://docs.mistral.ai/inference/pricing";
const DEEPSEEK_URL = "https://api-docs.deepseek.com/quick_start/pricing";
const GROQ_URL = "https://console.groq.com/docs/models";

export const MODELS: ModelPrice[] = [
  // ---------- OpenAI ----------
  // Batch is 50% off and also halves cached input. Cache writes are listed for the 30-minute cache.
  {
    id: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    provider: "openai",
    size: "flagship",
    inputPerM: 8,
    outputPerM: 40,
    cachedInputPerM: 0.4,
    cacheWritePerM: 10,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    sourceUrl: OPENAI_URL,
    checkedOn: CHECKED_ON,
  },
  {
    id: "gpt-6.2-sol",
    name: "GPT-6.2 Sol",
    provider: "openai",
    size: "mid",
    inputPerM: 2,
    outputPerM: 10,
    cachedInputPerM: 0.1,
    cacheWritePerM: 2.5,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    sourceUrl: OPENAI_URL,
    checkedOn: CHECKED_ON,
  },
  {
    id: "gpt-6.1-terra",
    name: "GPT-6.1 Terra",
    provider: "openai",
    size: "mid",
    inputPerM: 1,
    outputPerM: 5,
    cachedInputPerM: 0.05,
    cacheWritePerM: 1.25,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    sourceUrl: OPENAI_URL,
    checkedOn: CHECKED_ON,
  },
  {
    id: "gpt-6-luna",
    name: "GPT-6 Luna",
    provider: "openai",
    size: "small",
    inputPerM: 0.1,
    outputPerM: 0.5,
    cachedInputPerM: 0.01,
    cacheWritePerM: 0.125,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    sourceUrl: OPENAI_URL,
    checkedOn: CHECKED_ON,
  },

  // ---------- Anthropic ----------
  // 5-minute cache write is 1.25x input. Batch is 50% off and stacks with caching.
  {
    id: "claude-fable-5-2",
    name: "Claude Fable 5.2",
    provider: "anthropic",
    size: "flagship",
    inputPerM: 8,
    outputPerM: 40,
    cachedInputPerM: 0.2,
    cacheWritePerM: 10,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    sourceUrl: ANTHROPIC_URL,
    checkedOn: CHECKED_ON,
  },
  {
    id: "claude-opus-5-5",
    name: "Claude Opus 5.5",
    provider: "anthropic",
    size: "mid",
    inputPerM: 4,
    outputPerM: 20,
    cachedInputPerM: 0.2,
    cacheWritePerM: 5,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    sourceUrl: ANTHROPIC_URL,
    checkedOn: CHECKED_ON,
  },
  {
    id: "claude-sonnet-5-5",
    name: "Claude Sonnet 5.5",
    provider: "anthropic",
    size: "mid",
    inputPerM: 2,
    outputPerM: 10,
    cachedInputPerM: 0.1,
    cacheWritePerM: 2.5,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    sourceUrl: ANTHROPIC_URL,
    checkedOn: CHECKED_ON,
  },
  {
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    provider: "anthropic",
    size: "small",
    inputPerM: 0.1,
    outputPerM: 0.5,
    cachedInputPerM: 0.01,
    cacheWritePerM: 0.125,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    sourceUrl: ANTHROPIC_URL,
    checkedOn: CHECKED_ON,
    // Prompts over 100,000 tokens: $0.50 input / $2.50 output (5x).
    longPrompt: { aboveTokens: 100_000, priceMultiplier: 5 },
  },

  // ---------- Google Gemini ----------
  // Caching is implicit (no write surcharge; storage fees ignored).
  // Batch is 50% off, but cached tokens in batch are billed at the standard cache price.
  {
    id: "gemini-4-argon",
    name: "Gemini 4 Argon",
    provider: "google",
    size: "flagship",
    inputPerM: 4,
    outputPerM: 20,
    cachedInputPerM: 0.2,
    cacheWritePerM: 4,
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: GOOGLE_URL,
    checkedOn: CHECKED_ON,
  },
  {
    id: "gemini-3.8-flash",
    name: "Gemini 3.8 Flash",
    provider: "google",
    size: "mid",
    inputPerM: 0.75,
    outputPerM: 3.75,
    cachedInputPerM: 0.075,
    cacheWritePerM: 0.75,
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: GOOGLE_URL,
    checkedOn: CHECKED_ON,
    note: "Price valid through 2026-12-31. From 2027-01-01: $1.50 input / $7.50 output.",
  },
  {
    id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    provider: "google",
    size: "small",
    inputPerM: 0.3,
    outputPerM: 2.5,
    cachedInputPerM: 0.03,
    cacheWritePerM: 0.3,
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: GOOGLE_URL,
    checkedOn: CHECKED_ON,
  },

  // ---------- Mistral ----------
  // Batch is 50% off (docs.mistral.ai/capabilities/batch). Stacking with cache is not documented, so we assume it doesn't.
  {
    id: "mistral-large-4",
    name: "Mistral Large 4",
    provider: "mistral",
    size: "flagship",
    inputPerM: 0.7,
    outputPerM: 2.1,
    cachedInputPerM: 0.07,
    cacheWritePerM: 0.7,
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: MISTRAL_URL,
    checkedOn: CHECKED_ON,
  },
  {
    id: "mistral-5-flash",
    name: "Mistral 5 Flash",
    provider: "mistral",
    size: "mid",
    inputPerM: 0.21,
    outputPerM: 0.6,
    cachedInputPerM: 0.025,
    cacheWritePerM: 0.21,
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: MISTRAL_URL,
    checkedOn: CHECKED_ON,
  },
  {
    id: "mistral-5-nano",
    name: "Mistral 5 Nano",
    provider: "mistral",
    size: "small",
    inputPerM: 0.105,
    outputPerM: 0.3,
    cachedInputPerM: 0.0125,
    cacheWritePerM: 0.105,
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: MISTRAL_URL,
    checkedOn: CHECKED_ON,
  },

  // ---------- DeepSeek ----------
  // Only two models exist. We use PEAK prices (off-peak is half) so savings are never overstated.
  // Caching is automatic. No batch API.
  {
    id: "deepseek-v4-pro",
    name: "DeepSeek V4 Pro",
    provider: "deepseek",
    size: "flagship",
    inputPerM: 1.32,
    outputPerM: 3.96,
    cachedInputPerM: 0.044,
    cacheWritePerM: 1.32,
    batchDiscount: 0,
    batchStacksWithCache: false,
    sourceUrl: DEEPSEEK_URL,
    checkedOn: CHECKED_ON,
    note: "Peak-hour price. Off-peak is 50% cheaper.",
  },
  {
    id: "deepseek-flash",
    name: "DeepSeek V4.1 Flash",
    provider: "deepseek",
    size: "small",
    inputPerM: 0.3,
    outputPerM: 1.2,
    cachedInputPerM: 0.006,
    cacheWritePerM: 0.3,
    batchDiscount: 0,
    batchStacksWithCache: false,
    sourceUrl: DEEPSEEK_URL,
    checkedOn: CHECKED_ON,
    note: "Peak-hour price. Off-peak is 50% cheaper.",
  },

  // ---------- Groq (open-weight models) ----------
  // Llama models on Groq are "Contact sales", so we use the publicly priced open-weight models.
  // Cached input is 50% off (gpt-oss only). Batch is 50% off and does NOT stack with caching.
  {
    id: "openai/gpt-oss-120b",
    name: "gpt-oss-120b (Groq)",
    provider: "groq",
    size: "flagship",
    inputPerM: 0.33,
    outputPerM: 0.71,
    cachedInputPerM: 0.165,
    cacheWritePerM: 0.33,
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: GROQ_URL,
    checkedOn: CHECKED_ON,
  },
  {
    id: "qwen/qwen3.8-27b",
    name: "Qwen3.8 27B (Groq)",
    provider: "groq",
    size: "mid",
    inputPerM: 0.8,
    outputPerM: 4,
    cachedInputPerM: null,
    cacheWritePerM: 0.8,
    batchDiscount: 0,
    batchStacksWithCache: false,
    sourceUrl: GROQ_URL,
    checkedOn: CHECKED_ON,
    note: "Preview model. No prompt caching or batch support listed.",
  },
  {
    id: "openai/gpt-oss-20b",
    name: "gpt-oss-20b (Groq)",
    provider: "groq",
    size: "small",
    inputPerM: 0.17,
    outputPerM: 0.36,
    cachedInputPerM: 0.085,
    cacheWritePerM: 0.17,
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: GROQ_URL,
    checkedOn: CHECKED_ON,
  },
];

export function getModel(id: string): ModelPrice | undefined {
  return MODELS.find((model) => model.id === id);
}

export function getModelsByProvider(provider: Provider): ModelPrice[] {
  return MODELS.filter((model) => model.provider === provider);
}
