import { z } from "zod";
import { workloadLineSchema, type WorkloadLine } from "@/lib/workload";
import { INFERABLE_FIELDS, type InferableField } from "./fields";

// One workload read from the user's description, plus which fields were guessed.
export type IntakeWorkload = {
  line: WorkloadLine;
  inferred: InferableField[];
};

type ParseOutcome =
  | { ok: true; workloads: IntakeWorkload[]; skipped: number }
  | { ok: false; reason: "invalid_json" | "wrong_shape" };

// The model copies "200k a night" as 200000 + "day"; we do the conversion,
// because LLM arithmetic isn't reliable (a smaller model returned 2,000 a
// month for "2,000 every night"). A month is 30 days, 4.3 weeks, 720 hours.
const REQUESTS_PER_MONTH = { hour: 720, day: 30, week: 4.3, month: 1 } as const;

// Loose shape check for one item from the model. Exact limits are enforced
// afterwards by workloadLineSchema, the same schema the manual form uses.
const llmWorkloadSchema = z.object({
  label: z.string().optional(),
  modelId: z.string(),
  requestCount: z.number(),
  requestPeriod: z.enum(["hour", "day", "week", "month"]),
  avgInputTokens: z.number(),
  avgOutputTokens: z.number(),
  taskType: z.string(),
  quality: z.string(),
  cachedPrefixPercent: z.number(),
  batchablePercent: z.number(),
  inferredFields: z.array(z.string()).optional(),
});

const llmResponseSchema = z.object({ workloads: z.array(z.unknown()) });

function isInferableField(value: string): value is InferableField {
  return (INFERABLE_FIELDS as readonly string[]).includes(value);
}

// Never trust the model's output: parse it, check it, and drop anything that
// doesn't pass the same rules as a hand-typed form line.
export function parseIntakeResponse(text: string, makeId: () => string): ParseOutcome {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, reason: "invalid_json" };
  }

  const response = llmResponseSchema.safeParse(json);
  if (!response.success) return { ok: false, reason: "wrong_shape" };

  const workloads: IntakeWorkload[] = [];
  let skipped = 0;

  for (const item of response.data.workloads.slice(0, 10)) {
    const raw = llmWorkloadSchema.safeParse(item);
    if (!raw.success) {
      skipped++;
      continue;
    }
    const w = raw.data;

    const line = workloadLineSchema.safeParse({
      id: makeId(),
      label: w.label?.trim().slice(0, 60) || undefined,
      modelId: w.modelId,
      requestsPerMonth: Math.round(w.requestCount * REQUESTS_PER_MONTH[w.requestPeriod]),
      avgInputTokens: Math.round(w.avgInputTokens),
      avgOutputTokens: Math.round(w.avgOutputTokens),
      taskType: w.taskType,
      quality: w.quality,
      cachedPrefixShare: w.cachedPrefixPercent / 100,
      batchableShare: w.batchablePercent / 100,
    });

    if (!line.success) {
      skipped++;
      continue;
    }

    const inferred = [...new Set((w.inferredFields ?? []).filter(isInferableField))];
    workloads.push({ line: line.data, inferred });
  }

  return { ok: true, workloads, skipped };
}
