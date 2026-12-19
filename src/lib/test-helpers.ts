import type { WorkloadLine } from "@/lib/workload";

// Builds a workload line for tests. Defaults: 10,000 requests a month,
// 1,000 input tokens and 500 output tokens per request, no caching, no batch.
// Override only what a test cares about.
export function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "line-1",
    modelId: "claude-opus-5-5",
    requestsPerMonth: 10_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 500,
    taskType: "chat",
    quality: "frontier",
    cachedPrefixShare: 0,
    batchableShare: 0,
    ...overrides,
  };
}
