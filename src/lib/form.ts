import { z } from "zod";
import { getModelsByProvider } from "@/lib/pricing/models";
import {
  PROVIDERS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type Provider,
  type QualityRequirement,
  type TaskType,
} from "@/lib/types";
import { workloadLineSchema, type WorkloadLine } from "@/lib/workload";

// What the form holds while the user is typing. Numbers are kept as text so
// a field can be empty or contain "40,000" without breaking anything; they
// are converted and checked only when the user submits.
export type FormLine = {
  id: string;
  provider: Provider;
  modelId: string;
  requestsPerMonth: string;
  avgInputTokens: string;
  avgOutputTokens: string;
  taskType: TaskType;
  quality: QualityRequirement;
  cachedPrefixPercent: string; // 0 to 100
  batchablePercent: string; // 0 to 100
};

export type FieldErrors = Partial<Record<keyof FormLine, string>>;

// Used to check what comes back from localStorage, which could be old or edited.
export const storedFormLinesSchema = z
  .array(
    z.object({
      id: z.string(),
      provider: z.enum(PROVIDERS),
      modelId: z.string(),
      requestsPerMonth: z.string(),
      avgInputTokens: z.string(),
      avgOutputTokens: z.string(),
      taskType: z.enum(TASK_TYPES),
      quality: z.enum(QUALITY_REQUIREMENTS),
      cachedPrefixPercent: z.string(),
      batchablePercent: z.string(),
    }),
  )
  .min(1)
  .max(10);

export function defaultModelFor(provider: Provider): string {
  return getModelsByProvider(provider)[0].id; // flagship comes first in the table
}

export function newFormLine(id: string): FormLine {
  return {
    id,
    provider: "openai",
    modelId: defaultModelFor("openai"),
    requestsPerMonth: "50,000",
    avgInputTokens: "2,000",
    avgOutputTokens: "400",
    taskType: "chat",
    quality: "good-enough",
    cachedPrefixPercent: "50",
    batchablePercent: "0",
  };
}

// "40,000" -> 40000. Empty or non-numeric text -> NaN.
export function parseNumber(text: string): number {
  const cleaned = text.replace(/[,\s_]/g, "");
  return cleaned === "" ? Number.NaN : Number(cleaned);
}

// Friendly message per field, shown when that field fails validation.
const MESSAGES: Partial<Record<keyof FormLine, string>> = {
  modelId: "Pick a model from the list.",
  requestsPerMonth: "Enter a whole number of requests, at least 1.",
  avgInputTokens: "Enter a whole number of tokens, between 1 and 2,000,000.",
  avgOutputTokens: "Enter a whole number of tokens, between 1 and 200,000.",
  cachedPrefixPercent: "Enter a percentage from 0 to 100.",
  batchablePercent: "Enter a percentage from 0 to 100.",
};

// Schema field name -> form field name, for the two fields that differ.
const FIELD_FOR: Record<string, keyof FormLine> = {
  cachedPrefixShare: "cachedPrefixPercent",
  batchableShare: "batchablePercent",
};

export type ParseResult =
  | { ok: true; line: WorkloadLine }
  | { ok: false; errors: FieldErrors };

// Turns one form line into a validated workload line, or field errors.
export function parseFormLine(form: FormLine): ParseResult {
  const candidate = {
    id: form.id,
    modelId: form.modelId,
    requestsPerMonth: parseNumber(form.requestsPerMonth),
    avgInputTokens: parseNumber(form.avgInputTokens),
    avgOutputTokens: parseNumber(form.avgOutputTokens),
    taskType: form.taskType,
    quality: form.quality,
    cachedPrefixShare: parseNumber(form.cachedPrefixPercent) / 100,
    batchableShare: parseNumber(form.batchablePercent) / 100,
  };

  const result = workloadLineSchema.safeParse(candidate);
  if (result.success) return { ok: true, line: result.data };

  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const schemaField = String(issue.path[0]);
    const field = FIELD_FOR[schemaField] ?? (schemaField as keyof FormLine);
    errors[field] = MESSAGES[field] ?? "Check this value.";
  }
  return { ok: false, errors };
}
