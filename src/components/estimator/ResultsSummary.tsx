import { forwardRef } from "react";
import { LEVER_LABELS, LEVERS, type Report } from "@/lib/engine/optimize";
import { formatUSD } from "@/lib/format";
import { TASK_LABELS } from "@/lib/types";

// Plain results view for Day 2. The designed results page replaces it on Day 3;
// the data it shows comes straight from buildReport().
export const ResultsSummary = forwardRef<HTMLHeadingElement, { report: Report }>(
  function ResultsSummary({ report }, headingRef) {
    return (
      <section aria-labelledby="results-heading" className="flex flex-col gap-6">
        <h2
          id="results-heading"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-semibold focus:outline-none"
        >
          Your results
        </h2>

        <Verdict report={report} />

        <dl className="grid gap-4 sm:grid-cols-3">
          <Stat label="You spend today" value={`${formatUSD(report.currentMonthly)}/mo`} />
          <Stat label="Optimised spend" value={`${formatUSD(report.optimisedMonthly)}/mo`} />
          <Stat label="Annual savings" value={formatUSD(report.annualSavings)} highlight />
        </dl>

        <table className="w-full text-left text-sm">
          <caption className="mb-2 text-left font-semibold">Where the savings come from</caption>
          <thead>
            <tr className="border-b border-neutral-200 dark:border-neutral-800">
              <th scope="col" className="py-2">Lever (applied in this order)</th>
              <th scope="col" className="py-2 text-right">Monthly saving</th>
            </tr>
          </thead>
          <tbody>
            {LEVERS.map((lever) => (
              <tr key={lever} className="border-b border-neutral-100 dark:border-neutral-900">
                <td className="py-2">{LEVER_LABELS[lever]}</td>
                <td className="py-2 text-right tabular-nums">{formatUSD(report.savingsByLever[lever])}</td>
              </tr>
            ))}
            <tr>
              <td className="py-2 text-neutral-600 dark:text-neutral-400">
                Meterline committed capacity (20% off, on top)
              </td>
              <td className="py-2 text-right tabular-nums text-neutral-600 dark:text-neutral-400">
                {formatUSD(report.commitmentMonthlySavings)}
              </td>
            </tr>
          </tbody>
        </table>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="mb-2 text-left font-semibold">Per workload</caption>
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800">
                <th scope="col" className="py-2 pr-4">Workload</th>
                <th scope="col" className="py-2 pr-4">Today</th>
                <th scope="col" className="py-2 pr-4">Recommended</th>
                <th scope="col" className="py-2 text-right">Monthly saving</th>
              </tr>
            </thead>
            <tbody>
              {report.lines.map((result, index) => (
                <tr key={result.line.id} className="border-b border-neutral-100 align-top dark:border-neutral-900">
                  <th scope="row" className="py-3 pr-4 font-medium">
                    {index + 1}. {TASK_LABELS[result.line.taskType]}
                  </th>
                  <td className="py-3 pr-4">
                    {result.currentModel.name}
                    <br />
                    <span className="tabular-nums text-neutral-600 dark:text-neutral-400">
                      {formatUSD(result.currentMonthlyCost)}/mo
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    {result.recommendedModel.name}
                    {result.routedModel && (
                      <> + {Math.round(result.routedShare * 100)}% routed to {result.routedModel.name}</>
                    )}
                    <br />
                    <span className="text-neutral-600 dark:text-neutral-400">{result.reason}</span>
                  </td>
                  <td className="py-3 text-right font-medium tabular-nums">
                    {formatUSD(result.currentMonthlyCost - result.optimisedMonthlyCost)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  },
);

function Verdict({ report }: { report: Report }) {
  if (report.category === "low") {
    return (
      <p className="rounded-md bg-neutral-100 px-4 py-3 dark:bg-neutral-900">
        Good news: your setup is already efficient. We found {formatUSD(report.monthlySavings)}/month
        in possible savings, which probably isn&apos;t worth a migration.
      </p>
    );
  }
  if (report.category === "high") {
    return (
      <p className="rounded-md bg-emerald-50 px-4 py-3 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100">
        You could save {formatUSD(report.monthlySavings)} a month ({formatUSD(report.annualSavings)} a
        year). At this size, Meterline can make these changes for you: its gateway routes each
        request to the cheapest model that can handle it, and committed capacity takes another 20% off.
      </p>
    );
  }
  return (
    <p className="rounded-md bg-emerald-50 px-4 py-3 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100">
      You could save {formatUSD(report.monthlySavings)} a month ({formatUSD(report.annualSavings)} a year).
    </p>
  );
}

function Stat({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
      <dt className="text-sm text-neutral-600 dark:text-neutral-400">{label}</dt>
      <dd
        className={
          "mt-1 text-2xl font-semibold tabular-nums " +
          (highlight ? "text-emerald-700 dark:text-emerald-400" : "")
        }
      >
        {value}
      </dd>
    </div>
  );
}
