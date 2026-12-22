import { LEVER_LABELS, LEVERS, type Lever, type Report } from "@/lib/engine/optimize";
import { formatShare, formatUSD } from "@/lib/format";

const LEVER_HELP: Record<Lever, string> = {
  downgrade: "Same quality tier, cheaper model",
  routing: "Easy requests to a cheaper model",
  caching: "Repeated prompt prefix billed at cache price",
  batch: "Requests that can wait, at batch price",
};

// "Where the savings come from": one bar per lever, in the order they're
// applied, all on one baseline in one colour. It's a real table, so screen
// readers and copy-paste get the same numbers the bars show.
export function LeverBreakdown({ report }: { report: Report }) {
  const total = report.monthlySavings;

  return (
    <section aria-labelledby="levers-heading" className="flex flex-col gap-3">
      <h3 id="levers-heading" className="text-lg font-semibold">
        Where the savings come from
      </h3>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        Applied in this order, each to what&apos;s left after the one before, so nothing is counted twice.
      </p>

      <table className="w-full text-sm">
        <thead className="sr-only">
          <tr>
            <th scope="col">Lever</th>
            <th scope="col">Share of savings</th>
            <th scope="col">Monthly saving</th>
          </tr>
        </thead>
        <tbody>
          {LEVERS.map((lever, index) => {
            const amount = report.savingsByLever[lever];
            const share = total > 0 ? amount / total : 0;
            return (
              <tr key={lever} className="border-b border-neutral-100 last:border-0 dark:border-neutral-900">
                <th scope="row" className="w-[38%] py-3 pr-3 text-left align-middle font-normal">
                  <span className="font-medium">
                    {index + 1}. {LEVER_LABELS[lever]}
                  </span>
                  <span className="block text-xs text-neutral-600 dark:text-neutral-400">{LEVER_HELP[lever]}</span>
                </th>
                <td className="py-3 pr-3 align-middle">
                  <div className="flex items-center gap-2">
                    {/* The bar: decorative, the numbers in this row carry the meaning. */}
                    <div aria-hidden="true" className="h-3 flex-1">
                      {share > 0 && (
                        <div
                          className="h-3 rounded-r bg-emerald-600 dark:bg-emerald-400"
                          style={{ width: `${Math.max(share * 100, 1)}%` }}
                          title={`${LEVER_LABELS[lever]}: ${formatUSD(amount)}/mo (${formatShare(share)})`}
                        />
                      )}
                    </div>
                    <span className="w-10 text-right text-xs tabular-nums text-neutral-600 dark:text-neutral-400">
                      {formatShare(share)}
                    </span>
                  </div>
                </td>
                <td className="w-[22%] py-3 text-right align-middle font-medium tabular-nums">
                  {formatUSD(amount)}
                  <span className="font-normal text-neutral-600 dark:text-neutral-400">/mo</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
