import { getModel, MODELS, type ModelPrice } from "@/lib/pricing/models";
import { getTier, meetsRequirement } from "@/lib/tiers/tiers";
import type { Tier } from "@/lib/types";
import type { WorkloadLine } from "@/lib/workload";
import { monthlyListCost } from "./baseline";

export type ModelOption = {
  model: ModelPrice;
  tier: Tier; // the model's tier for this line's task
  monthlyCost: number; // at list prices
  monthlySavings: number; // compared with the current model, at list prices
};

// Every model that meets the line's quality requirement AND is cheaper than
// the current model, cheapest first. The current model is never included.
// Models from any provider are considered.
export function findCheaperModels(line: WorkloadLine): ModelOption[] {
  const current = getModel(line.modelId);
  if (!current) return [];

  const currentCost = monthlyListCost(line, current);

  return MODELS.filter((model) => model.id !== current.id)
    .filter((model) => meetsRequirement(model.id, line.taskType, line.quality))
    .map((model) => {
      const monthlyCost = monthlyListCost(line, model);
      return {
        model,
        tier: getTier(model.id, line.taskType),
        monthlyCost,
        monthlySavings: currentCost - monthlyCost,
      };
    })
    .filter((option) => option.monthlySavings > 0)
    .sort((a, b) => a.monthlyCost - b.monthlyCost);
}

// The single best downgrade: the cheapest model that still meets the
// requirement. null when the user is already on the cheapest suitable model.
export function recommendDowngrade(line: WorkloadLine): ModelOption | null {
  return findCheaperModels(line)[0] ?? null;
}
