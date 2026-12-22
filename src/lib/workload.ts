import { z } from "zod";
import { getModel } from "@/lib/pricing/models";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/types";

// One line of a user's workload, e.g. "support bot on Claude Opus 5.5".
// This single schema is used by the form, by the AI intake (to check the
// LLM's JSON) and by the cost engine, so all three agree on the shape.
export const workloadLineSchema = z.object({
  id: z.string().min(1),
  // Optional short name, e.g. "Support bot". Shown on the results page.
  label: z.string().trim().max(60).optional(),
  modelId: z.string().refine((id) => getModel(id) !== undefined, {
    message: "Unknown model",
  }),
  requestsPerMonth: z.number().int().min(1).max(10_000_000_000),
  avgInputTokens: z.number().int().min(1).max(2_000_000),
  avgOutputTokens: z.number().int().min(1).max(200_000),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQUIREMENTS),
  // Share of each prompt that is the same every time (system prompt, shared context). 0 to 1.
  cachedPrefixShare: z.number().min(0).max(1),
  // Share of requests that can wait up to 24 hours. 0 to 1.
  batchableShare: z.number().min(0).max(1),
});

export type WorkloadLine = z.infer<typeof workloadLineSchema>;

export const workloadSchema = z.array(workloadLineSchema).min(1).max(10);
