import type { LineResult } from "@/lib/engine/optimize";
import { formatUSD } from "@/lib/format";
import { TASK_LABELS, type Tier } from "@/lib/types";

const TIER_LABELS: Record<Tier, string> = {
  frontier: "Frontier",
  strong: "Strong",
  basic: "Basic",
  unsuitable: "Unsuitable",
};

// One workload: what it costs now, what we recommend and why, and the top
// three model options side by side.
export function WorkloadResult({ result, index }: { result: LineResult; index: number }) {
  const { line, currentModel, recommendedModel, routedModel } = result;
  const saving = result.currentMonthlyCost - result.optimisedMonthlyCost;
  const title = line.label || TASK_LABELS[line.taskType];
  const headingId = `${line.id}-result`;

  return (
    <article aria-labelledby={headingId} className="flex flex-col gap-4 border-t border-neutral-200 pt-6 dark:border-neutral-800">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 id={headingId} className="text-lg font-semibold">
          {index + 1}. {title}
        </h3>
        <p className="text-sm tabular-nums">
          <span className="text-neutral-600 dark:text-neutral-400">{formatUSD(result.currentMonthlyCost)}/mo</span>
          <span aria-hidden="true"> → </span>
          <span className="sr-only"> becomes </span>
          <span className="font-semibold">{formatUSD(result.optimisedMonthlyCost)}/mo</span>
          {saving > 0 && (
            <span className="ml-2 font-semibold text-emerald-700 dark:text-emerald-400">
              saves {formatUSD(saving)}/mo
            </span>
          )}
        </p>
      </div>

      <div className="flex flex-col gap-1">
        <p className="font-medium">
          {recommendedModel.id === currentModel.id ? (
            <>Keep {currentModel.name}</>
          ) : (
            <>
              Switch from {currentModel.name} to {recommendedModel.name}
            </>
          )}
          {routedModel && (
            <>
              , and route {Math.round(result.routedShare * 100)}% of easy requests to {routedModel.name}
            </>
          )}
        </p>
        <p className="text-sm text-neutral-700 dark:text-neutral-300">{result.reason}</p>
      </div>

      {/* On phones the trade-offs sit under each model name instead of in a
          fourth column, so nothing is pushed off-screen. */}
      <div>
        <table className="w-full text-left text-sm">
          <caption className="mb-2 text-left text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Top options for this workload, cheapest first (with caching and batch applied)
          </caption>
          <thead>
            <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
              <th scope="col" className="py-2 pr-4 font-medium">Model</th>
              <th scope="col" className="py-2 pr-4 font-medium">Quality for {TASK_LABELS[line.taskType].toLowerCase()}</th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">Monthly cost</th>
              <th scope="col" className="hidden py-2 font-medium sm:table-cell">Trade-offs</th>
            </tr>
          </thead>
          <tbody>
            {result.options.map((option) => {
              const isRecommended = option.model.id === recommendedModel.id;
              const tradeOffs = option.tradeOffs.length > 0 ? option.tradeOffs.join(" · ") : "None";
              return (
                <tr key={option.model.id} className="border-b border-neutral-100 align-top last:border-0 dark:border-neutral-900">
                  <th scope="row" className="py-2.5 pr-4 font-medium">
                    {option.model.name}
                    {isRecommended && (
                      <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-100">
                        Recommended
                      </span>
                    )}
                    {option.isCurrent && (
                      <span className="ml-2 rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] font-semibold text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200">
                        Current
                      </span>
                    )}
                    <span className="mt-1 block text-xs font-normal text-neutral-600 sm:hidden dark:text-neutral-400">
                      Trade-offs: {tradeOffs}
                    </span>
                  </th>
                  <td className="py-2.5 pr-4">{TIER_LABELS[option.tier]}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{formatUSD(option.optimisedCost)}</td>
                  <td className="hidden py-2.5 text-neutral-700 sm:table-cell dark:text-neutral-300">{tradeOffs}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </article>
  );
}
