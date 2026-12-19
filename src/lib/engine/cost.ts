import type { ModelPrice } from "@/lib/pricing/models";
import type { WorkloadLine } from "@/lib/workload";
import { CACHE_HIT_RATE, MIN_CACHEABLE_PREFIX_TOKENS } from "./assumptions";

const ONE_MILLION = 1_000_000;

export type CostOptions = {
  useCache: boolean;
  useBatch: boolean;
};

// Can this line's repeated prefix be cached on this model?
export function canCache(line: WorkloadLine, model: ModelPrice): boolean {
  const prefixTokensPerRequest = line.avgInputTokens * line.cachedPrefixShare;
  return (
    model.cachedInputPerM !== null &&
    prefixTokensPerRequest >= MIN_CACHEABLE_PREFIX_TOKENS
  );
}

// 1 normally; higher when the model charges more for very long prompts.
export function priceMultiplier(line: WorkloadLine, model: ModelPrice): number {
  if (model.longPrompt && line.avgInputTokens > model.longPrompt.aboveTokens) {
    return model.longPrompt.priceMultiplier;
  }
  return 1;
}

// Monthly cost of sending `requests` requests from this line to `model`.
// This is the only place in the app that turns tokens into dollars, so
// every lever is priced the same way.
export function costForRequests(
  line: WorkloadLine,
  model: ModelPrice,
  requests: number,
  options: CostOptions,
): number {
  const inputTokens = requests * line.avgInputTokens;
  const outputTokens = requests * line.avgOutputTokens;

  // Split input into the repeated prefix (cacheable) and the fresh part.
  const useCache = options.useCache && canCache(line, model);
  const prefixTokens = useCache ? inputTokens * line.cachedPrefixShare : 0;
  const freshTokens = inputTokens - prefixTokens;
  const cacheReadTokens = prefixTokens * CACHE_HIT_RATE;
  const cacheWriteTokens = prefixTokens - cacheReadTokens;

  const m = priceMultiplier(line, model);
  const freshCost = (freshTokens / ONE_MILLION) * model.inputPerM * m;
  const outputCost = (outputTokens / ONE_MILLION) * model.outputPerM * m;
  const cacheWriteCost = (cacheWriteTokens / ONE_MILLION) * model.cacheWritePerM * m;
  const cacheReadCost = (cacheReadTokens / ONE_MILLION) * (model.cachedInputPerM ?? 0) * m;

  const total = freshCost + outputCost + cacheWriteCost + cacheReadCost;

  const useBatch = options.useBatch && model.batchDiscount > 0;
  if (!useBatch) return total;

  // Only the batchable share of requests gets the discount. Some providers
  // (Google, Groq) don't discount cached reads inside a batch.
  const discountable = model.batchStacksWithCache ? total : total - cacheReadCost;
  return total - discountable * line.batchableShare * model.batchDiscount;
}
