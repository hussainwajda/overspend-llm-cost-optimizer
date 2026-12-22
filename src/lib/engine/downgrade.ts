import { getModel, MODELS, type ModelPrice } from "@/lib/pricing/models";
import { getTier, meetsRequirement } from "@/lib/tiers/tiers";
import type { Tier } from "@/lib/types";
import type { WorkloadLine } from "@/lib/workload";
import { canCache, priceMultiplier } from "./cost";
import { PROVIDER_SWITCH_THRESHOLD } from "./assumptions";
import { monthlyListCost, monthlyOptimisedCost } from "./baseline";

export type ModelOption = {
  model: ModelPrice;
  tier: Tier; // the model's tier for this line's task
  monthlyCost: number; // at list prices
  optimisedCost: number; // with caching and batch applied where possible
  monthlySavings: number; // list-price saving compared with the current model
};

function toOption(line: WorkloadLine, model: ModelPrice, currentListCost: number): ModelOption {
  const monthlyCost = monthlyListCost(line, model);
  return {
    model,
    tier: getTier(model.id, line.taskType),
    monthlyCost,
    optimisedCost: monthlyOptimisedCost(line, model),
    monthlySavings: currentListCost - monthlyCost,
  };
}

// 0 = the model itself, 1 = same provider, 2 = different provider.
// Switching provider has real costs (new API key, prompt re-testing), so on
// a price tie we prefer the model the user already knows.
export function familiarity(model: ModelPrice, reference: ModelPrice): number {
  if (model.id === reference.id) return 0;
  if (model.provider === reference.provider) return 1;
  return 2;
}

// Cheapest optimised cost first; ties broken by familiarity.
function byCostThenFamiliarity(reference: ModelPrice) {
  return (a: ModelOption, b: ModelOption) => {
    const difference = a.optimisedCost - b.optimisedCost;
    if (Math.abs(difference) > 1e-9) return difference;
    return familiarity(a.model, reference) - familiarity(b.model, reference);
  };
}

// Every model (from any provider) that meets the line's quality requirement
// and is cheaper than the current model at list price.
// Sorted by what each would really cost once caching and batch are applied,
// so a model with no prompt caching doesn't win just on list price.
export function findCheaperModels(line: WorkloadLine): ModelOption[] {
  const current = getModel(line.modelId);
  if (!current) return [];

  const currentListCost = monthlyListCost(line, current);

  return MODELS.filter((model) => model.id !== current.id)
    .filter((model) => meetsRequirement(model.id, line.taskType, line.quality))
    .map((model) => toOption(line, model, currentListCost))
    .filter((option) => option.monthlySavings > 0)
    .sort(byCostThenFamiliarity(current));
}

// The model to move the whole line to, or null to stay put.
// We only switch when the new model is cheaper after caching and batch too;
// otherwise the user is already on the best option for their requirement.
// If a model from the same provider is within 10% of the cheapest, we pick it:
// a few dollars isn't worth a new API key and re-testing every prompt.
export function recommendDowngrade(line: WorkloadLine): ModelOption | null {
  const current = getModel(line.modelId);
  if (!current) return null;

  const options = findCheaperModels(line);
  const cheapest = options[0];
  if (!cheapest) return null;

  const sameProvider = options.find((option) => option.model.provider === current.provider);
  const pick =
    sameProvider && sameProvider.optimisedCost <= cheapest.optimisedCost * (1 + PROVIDER_SWITCH_THRESHOLD)
      ? sameProvider
      : cheapest;

  const currentOptimised = monthlyOptimisedCost(line, current);
  return pick.optimisedCost < currentOptimised ? pick : null;
}

// Short, honest notes about what switching from the current model to `model`
// would lose or involve. Only things that actually change are listed.
export function tradeOffs(line: WorkloadLine, model: ModelPrice): string[] {
  const current = getModel(line.modelId);
  if (!current || model.id === current.id) return [];

  const notes: string[] = [];
  if (model.provider !== current.provider) {
    notes.push("Different provider: new API key and prompt re-testing");
  }
  if (canCache(line, current) && !canCache(line, model)) {
    notes.push("No prompt caching");
  }
  if (line.batchableShare > 0 && current.batchDiscount > 0 && model.batchDiscount === 0) {
    notes.push("No batch discount");
  }
  if (priceMultiplier(line, model) > 1) {
    notes.push("Long-prompt surcharge applies at your prompt size");
  }
  if (model.note) notes.push(model.note);
  return notes;
}

export type ComparisonRow = ModelOption & {
  isCurrent: boolean;
  tradeOffs: string[];
};

// The top options for a line: the current model plus every model that
// meets the requirement, ranked by optimised cost. Used for the comparison table.
export function compareOptions(line: WorkloadLine, limit = 3): ComparisonRow[] {
  const current = getModel(line.modelId);
  if (!current) return [];

  const currentListCost = monthlyListCost(line, current);

  return MODELS.filter(
    (model) =>
      model.id === current.id ||
      meetsRequirement(model.id, line.taskType, line.quality),
  )
    .map((model) => toOption(line, model, currentListCost))
    .sort(byCostThenFamiliarity(current))
    .slice(0, limit)
    .map((option) => ({
      ...option,
      isCurrent: option.model.id === current.id,
      tradeOffs: tradeOffs(line, option.model),
    }));
}
