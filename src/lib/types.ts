// Shared lists used across the app. Each list is written once here and
// reused by the form dropdowns, the Zod schema and the cost engine.

export const PROVIDERS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
] as const;
export type Provider = (typeof PROVIDERS)[number];

export const PROVIDER_LABELS: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google Gemini",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq (open-weight)",
};

export const TASK_TYPES = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

export const QUALITY_REQUIREMENTS = [
  "frontier",
  "good-enough",
  "cheapest",
] as const;
export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  "good-enough": "Good enough is fine",
  cheapest: "Cheapest that works",
};

// Quality tiers, from worst to best. The order matters: tiers.ts compares
// tiers by their position in this list.
export const TIERS = ["unsuitable", "basic", "strong", "frontier"] as const;
export type Tier = (typeof TIERS)[number];

// "flagship", "mid" and "small" describe where a model sits in its own
// provider's lineup. They say nothing about quality across providers.
export type ModelSize = "flagship" | "mid" | "small";
