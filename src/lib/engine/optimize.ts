import { getModel, MODELS, type ModelPrice } from "@/lib/pricing/models";
import { meetsRequirement } from "@/lib/tiers/tiers";
import { QUALITY_LABELS, TASK_LABELS, type QualityRequirement } from "@/lib/types";
import type { WorkloadLine } from "@/lib/workload";
import {
  COMMITMENT_DISCOUNT,
  HIGH_SAVINGS_THRESHOLD,
  LOW_SAVINGS_PERCENT,
  LOW_SAVINGS_THRESHOLD,
  ROUTING_MIN_SAVING,
  ROUTING_SHARE,
} from "./assumptions";
import { monthlyListCost } from "./baseline";
import { costForRequests } from "./cost";
import {
  compareOptions,
  familiarity,
  recommendDowngrade,
  type ComparisonRow,
} from "./downgrade";

// ---------------------------------------------------------------------------
// The order levers are applied in, and why (see COST_ENGINE.md):
//   1. downgrade  - choose the model first; every other price depends on it
//   2. routing    - send a share of easy requests to a cheaper model
//   3. caching    - priced on the models chosen above, never on a model we're replacing
//   4. batch      - discount on whatever is left, for traffic that can wait
// Meterline's commitment discount is applied last, on the final bill.
//
// Each lever's saving = cost before it - cost after it. Because each step
// starts from the previous step's cost, the savings always add up exactly to
// (today's cost - optimised cost). Nothing can be counted twice.
// ---------------------------------------------------------------------------

export const LEVERS = ["downgrade", "routing", "caching", "batch"] as const;
export type Lever = (typeof LEVERS)[number];

export const LEVER_LABELS: Record<Lever, string> = {
  downgrade: "Model downgrade",
  routing: "Routing",
  caching: "Prompt caching",
  batch: "Batch pricing",
};

// A plan describes how a line would run after some levers are switched on.
export type Plan = {
  primary: ModelPrice; // model that handles most (or all) requests
  routedTo: ModelPrice | null; // cheaper model for the easy share, if any
  useCache: boolean;
  useBatch: boolean;
};

export function planCost(line: WorkloadLine, plan: Plan): number {
  const routedRequests = plan.routedTo ? line.requestsPerMonth * ROUTING_SHARE : 0;
  const primaryRequests = line.requestsPerMonth - routedRequests;
  const options = { useCache: plan.useCache, useBatch: plan.useBatch };

  let cost = costForRequests(line, plan.primary, primaryRequests, options);
  if (plan.routedTo) {
    cost += costForRequests(line, plan.routedTo, routedRequests, options);
  }
  return cost;
}

// Easy requests need one quality level less than the line as a whole.
function routingRequirement(quality: QualityRequirement): QualityRequirement {
  return quality === "frontier" ? "good-enough" : "cheapest";
}

// The cheaper model to route easy requests to, or null if routing isn't worth it.
// Judged on the final cost (with caching and batch), so routing to a model
// without prompt caching is rejected when it would cost more overall, and it
// must cut the line's cost by at least ROUTING_MIN_SAVING (10%).
export function findRoutingTarget(line: WorkloadLine, primary: ModelPrice): ModelPrice | null {
  const requirement = routingRequirement(line.quality);
  const primaryListCost = monthlyListCost(line, primary);
  const costWithoutRouting = planCost(line, {
    primary,
    routedTo: null,
    useCache: true,
    useBatch: true,
  });

  let best: ModelPrice | null = null;
  let bestCost = costWithoutRouting;

  // Same-provider models are checked first, so on a price tie they win.
  const candidates = [...MODELS].sort(
    (a, b) => familiarity(a, primary) - familiarity(b, primary),
  );

  for (const model of candidates) {
    if (model.id === primary.id) continue;
    if (!meetsRequirement(model.id, line.taskType, requirement)) continue;
    if (monthlyListCost(line, model) >= primaryListCost) continue;

    const cost = planCost(line, { primary, routedTo: model, useCache: true, useBatch: true });
    if (cost < bestCost) {
      best = model;
      bestCost = cost;
    }
  }

  const saving = costWithoutRouting - bestCost;
  return saving >= costWithoutRouting * ROUTING_MIN_SAVING ? best : null;
}

export type LeverSaving = { lever: Lever; monthlySavings: number };

export type LineResult = {
  line: WorkloadLine;
  currentModel: ModelPrice;
  currentMonthlyCost: number;
  recommendedModel: ModelPrice; // same as currentModel when there's no downgrade
  routedModel: ModelPrice | null;
  routedShare: number; // 0 when there's no routing
  optimisedMonthlyCost: number; // after all four levers
  savingsByLever: LeverSaving[]; // in the order the levers were applied
  commitmentSavings: number; // extra saving with Meterline's discount
  options: ComparisonRow[]; // top three models for this line
  reason: string; // one sentence for the results page
};

export function optimiseLine(line: WorkloadLine): LineResult {
  const current = getModel(line.modelId);
  if (!current) throw new Error(`Unknown model: ${line.modelId}`);

  // Step 0: today
  const plan: Plan = { primary: current, routedTo: null, useCache: false, useBatch: false };
  const currentCost = planCost(line, plan);
  const savingsByLever: LeverSaving[] = [];
  let previousCost = currentCost;

  function record(lever: Lever) {
    const cost = planCost(line, plan);
    savingsByLever.push({ lever, monthlySavings: previousCost - cost });
    previousCost = cost;
  }

  // Step 1: downgrade
  const downgrade = recommendDowngrade(line);
  if (downgrade) plan.primary = downgrade.model;
  record("downgrade");

  // Step 2: routing
  plan.routedTo = findRoutingTarget(line, plan.primary);
  record("routing");

  // Step 3: caching
  plan.useCache = true;
  record("caching");

  // Step 4: batch
  plan.useBatch = true;
  record("batch");

  const optimisedCost = previousCost;

  return {
    line,
    currentModel: current,
    currentMonthlyCost: currentCost,
    recommendedModel: plan.primary,
    routedModel: plan.routedTo,
    routedShare: plan.routedTo ? ROUTING_SHARE : 0,
    optimisedMonthlyCost: optimisedCost,
    savingsByLever,
    commitmentSavings: optimisedCost * COMMITMENT_DISCOUNT,
    options: compareOptions(line),
    reason: explain(line, current, plan, savingsByLever),
  };
}

function savingFor(savings: LeverSaving[], lever: Lever): number {
  return savings.find((s) => s.lever === lever)?.monthlySavings ?? 0;
}

// One plain sentence explaining the main recommendation for a line.
function explain(
  line: WorkloadLine,
  current: ModelPrice,
  plan: Plan,
  savings: LeverSaving[],
): string {
  const task = TASK_LABELS[line.taskType].toLowerCase();
  const quality = QUALITY_LABELS[line.quality].toLowerCase();

  if (plan.primary.id !== current.id) {
    const before = monthlyListCost(line, current);
    const after = monthlyListCost(line, plan.primary);
    const percent = Math.round((1 - after / before) * 100);
    return `${plan.primary.name} meets "${quality}" for ${task} and costs ${percent}% less at list price.`;
  }

  if (plan.routedTo) {
    return `No cheaper model meets "${quality}" for ${task}, so keep ${current.name} and route about ${Math.round(ROUTING_SHARE * 100)}% of easy requests to ${plan.routedTo.name}.`;
  }

  const caching = savingFor(savings, "caching");
  const batch = savingFor(savings, "batch");
  if (caching > 0 && batch > 0) {
    return `${current.name} is already the best fit for ${task}; the savings come from prompt caching and batch pricing.`;
  }
  if (caching > 0) {
    return `${current.name} is already the best fit for ${task}; the saving comes from caching your repeated prompt prefix.`;
  }
  if (batch > 0) {
    return `${current.name} is already the best fit for ${task}; the saving comes from batching requests that can wait.`;
  }
  return `${current.name} is already the cheapest model that meets "${quality}" for ${task}. Nothing to change here.`;
}

// ---------------------------------------------------------------------------
// Whole report
// ---------------------------------------------------------------------------

export type ReportCategory = "high" | "normal" | "low";

export type Report = {
  lines: LineResult[];
  currentMonthly: number;
  optimisedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  savingsByLever: Record<Lever, number>;
  commitmentMonthlySavings: number; // extra on top, with Meterline
  category: ReportCategory;
};

export function categorise(currentMonthly: number, monthlySavings: number): ReportCategory {
  if (monthlySavings > HIGH_SAVINGS_THRESHOLD) return "high";
  if (
    monthlySavings < LOW_SAVINGS_THRESHOLD ||
    monthlySavings < currentMonthly * LOW_SAVINGS_PERCENT
  ) {
    return "low";
  }
  return "normal";
}

export function buildReport(lines: WorkloadLine[]): Report {
  const results = lines.map(optimiseLine);

  const sum = (pick: (r: LineResult) => number) =>
    results.reduce((total, r) => total + pick(r), 0);

  const currentMonthly = sum((r) => r.currentMonthlyCost);
  const optimisedMonthly = sum((r) => r.optimisedMonthlyCost);
  const monthlySavings = currentMonthly - optimisedMonthly;

  const savingsByLever = Object.fromEntries(
    LEVERS.map((lever) => [lever, sum((r) => savingFor(r.savingsByLever, lever))]),
  ) as Record<Lever, number>;

  return {
    lines: results,
    currentMonthly,
    optimisedMonthly,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    savingsByLever,
    commitmentMonthlySavings: sum((r) => r.commitmentSavings),
    category: categorise(currentMonthly, monthlySavings),
  };
}
