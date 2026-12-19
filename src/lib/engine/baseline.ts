import type { ModelPrice } from "@/lib/pricing/models";
import type { WorkloadLine } from "@/lib/workload";

const ONE_MILLION = 1_000_000;

// Monthly cost of a workload line at plain list prices:
// no caching, no batch, no discounts. This is the "what you pay today" number.
export function monthlyListCost(line: WorkloadLine, model: ModelPrice): number {
  const inputTokens = line.requestsPerMonth * line.avgInputTokens;
  const outputTokens = line.requestsPerMonth * line.avgOutputTokens;

  const inputCost = (inputTokens / ONE_MILLION) * model.inputPerM;
  const outputCost = (outputTokens / ONE_MILLION) * model.outputPerM;

  return inputCost + outputCost;
}
