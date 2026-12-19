import type { ModelPrice } from "@/lib/pricing/models";
import type { WorkloadLine } from "@/lib/workload";
import { costForRequests } from "./cost";

// Monthly cost of a workload line at plain list prices:
// no caching, no batch, no discounts. This is the "what you pay today" number.
export function monthlyListCost(line: WorkloadLine, model: ModelPrice): number {
  return costForRequests(line, model, line.requestsPerMonth, {
    useCache: false,
    useBatch: false,
  });
}

// Monthly cost of the whole line on one model with caching and batch applied
// wherever this line and model allow it. Used to rank model options fairly.
export function monthlyOptimisedCost(line: WorkloadLine, model: ModelPrice): number {
  return costForRequests(line, model, line.requestsPerMonth, {
    useCache: true,
    useBatch: true,
  });
}
