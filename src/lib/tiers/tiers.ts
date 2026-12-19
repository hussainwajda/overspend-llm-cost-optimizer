import type { QualityRequirement, TaskType, Tier } from "@/lib/types";
import { TIERS } from "@/lib/types";

// How tiers work (full reasoning and sources are in MODEL_TIERS.md):
//
// 1. Every model gets ONE base tier from a public benchmark: the
//    Artificial Analysis Intelligence Index. Where a model isn't listed
//    there, we use the provider's own docs and say it's a judgment call.
//      frontier: index 52 or higher
//      strong:   index 33 to 51
//      basic:    below 33
//
// 2. The base tier is adjusted for the task:
//      easy tasks (classification, summarisation): one tier up, because
//        smaller models do these about as well as frontier ones
//      hard tasks (code, agentic): one tier down, except frontier stays
//        frontier, because mistakes compound over many steps
//      chat and RAG: no change

export type TierEvidence = {
  baseTier: Exclude<Tier, "unsuitable">;
  evidence: string; // one line a reviewer can check
  sourceUrl: string;
  isJudgment: boolean; // true when no benchmark score was available
};

const AA_URL = "https://artificialanalysis.ai/leaderboards/models";
const GOOGLE_DOCS_URL = "https://ai.google.dev/gemini-api/docs/pricing";
const DEEPSEEK_DOCS_URL = "https://api-docs.deepseek.com/quick_start/pricing";
const GROQ_DOCS_URL = "https://console.groq.com/docs/models";

export const MODEL_TIERS: Record<string, TierEvidence> = {
  // OpenAI
  "gpt-6.3-astra": { baseTier: "frontier", evidence: "AA Intelligence Index 61", sourceUrl: AA_URL, isJudgment: false },
  "gpt-6.2-sol": { baseTier: "frontier", evidence: "AA Intelligence Index 54", sourceUrl: AA_URL, isJudgment: false },
  "gpt-6.1-terra": { baseTier: "strong", evidence: "AA Intelligence Index 47", sourceUrl: AA_URL, isJudgment: false },
  "gpt-6-luna": { baseTier: "basic", evidence: "AA Intelligence Index 24", sourceUrl: AA_URL, isJudgment: false },

  // Anthropic
  "claude-fable-5-2": { baseTier: "frontier", evidence: "AA Intelligence Index 62", sourceUrl: AA_URL, isJudgment: false },
  "claude-opus-5-5": { baseTier: "frontier", evidence: "AA Intelligence Index 55", sourceUrl: AA_URL, isJudgment: false },
  "claude-sonnet-5-5": { baseTier: "frontier", evidence: "AA Intelligence Index 52", sourceUrl: AA_URL, isJudgment: false },
  "claude-haiku-5-5": { baseTier: "strong", evidence: "AA Intelligence Index 34", sourceUrl: AA_URL, isJudgment: false },

  // Google: not yet scored on AA at time of checking, so placed from Google's own descriptions
  "gemini-4-argon": { baseTier: "frontier", evidence: 'Google: "Our flagship reasoning model"', sourceUrl: GOOGLE_DOCS_URL, isJudgment: true },
  "gemini-3.8-flash": { baseTier: "strong", evidence: 'Google: "Our most intelligent Flash model"', sourceUrl: GOOGLE_DOCS_URL, isJudgment: true },
  "gemini-3.5-flash-lite": { baseTier: "basic", evidence: 'Google: "A cost-efficient model, optimized for high-volume agentic tasks"', sourceUrl: GOOGLE_DOCS_URL, isJudgment: true },

  // Mistral
  "mistral-large-4": { baseTier: "basic", evidence: "AA Intelligence Index 24", sourceUrl: AA_URL, isJudgment: false },
  "mistral-5-flash": { baseTier: "strong", evidence: "AA Intelligence Index 37", sourceUrl: AA_URL, isJudgment: false },
  "mistral-5-nano": { baseTier: "strong", evidence: "AA Intelligence Index 33", sourceUrl: AA_URL, isJudgment: false },

  // DeepSeek
  "deepseek-v4-pro": { baseTier: "strong", evidence: "Not scored on AA; DeepSeek's flagship, placed no lower than V4.1 Flash", sourceUrl: DEEPSEEK_DOCS_URL, isJudgment: true },
  "deepseek-flash": { baseTier: "strong", evidence: "AA Intelligence Index 38", sourceUrl: AA_URL, isJudgment: false },

  // Groq open-weight models: not scored on AA at time of checking
  "openai/gpt-oss-120b": { baseTier: "basic", evidence: "Not scored on AA; older open-weight model", sourceUrl: GROQ_DOCS_URL, isJudgment: true },
  "qwen/qwen3.8-27b": { baseTier: "basic", evidence: "Not scored on AA; 27B preview model", sourceUrl: GROQ_DOCS_URL, isJudgment: true },
  "openai/gpt-oss-20b": { baseTier: "basic", evidence: "Not scored on AA; smallest open-weight model", sourceUrl: GROQ_DOCS_URL, isJudgment: true },
};

const EASY_TASKS: TaskType[] = ["classification", "summarisation"];
const HARD_TASKS: TaskType[] = ["code", "agentic"];

function tierIndex(tier: Tier): number {
  return TIERS.indexOf(tier);
}

function moveTier(tier: Tier, steps: number): Tier {
  const index = tierIndex(tier) + steps;
  const clamped = Math.min(Math.max(index, 0), TIERS.length - 1);
  return TIERS[clamped];
}

// The quality tier a model has for a specific task.
export function getTier(modelId: string, task: TaskType): Tier {
  const entry = MODEL_TIERS[modelId];
  if (!entry) return "unsuitable"; // unknown model: never recommend it

  const base = entry.baseTier;
  if (EASY_TASKS.includes(task)) return moveTier(base, 1);
  if (HARD_TASKS.includes(task)) return base === "frontier" ? base : moveTier(base, -1);
  return base;
}

// The lowest tier that satisfies what the user asked for.
export function minimumTier(requirement: QualityRequirement): Tier {
  if (requirement === "frontier") return "frontier";
  if (requirement === "good-enough") return "strong";
  return "basic"; // "cheapest that works" still has to be able to do the task
}

export function meetsRequirement(
  modelId: string,
  task: TaskType,
  requirement: QualityRequirement,
): boolean {
  return tierIndex(getTier(modelId, task)) >= tierIndex(minimumTier(requirement));
}
