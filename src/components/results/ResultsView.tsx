import type { ReactNode, RefObject } from "react";
import { COMMITMENT_DISCOUNT, ROUTING_SHARE } from "@/lib/engine/assumptions";
import type { Report } from "@/lib/engine/optimize";
import { formatPercent, formatUSD } from "@/lib/format";
import { LeverBreakdown } from "./LeverBreakdown";
import { WorkloadResult } from "./WorkloadResult";

type Props = {
  report: Report;
  // "owner" on the calculator page ("you could save"), "shared" on a public
  // share link ("this setup could save").
  audience?: "owner" | "shared";
  headingRef?: RefObject<HTMLHeadingElement | null>;
  actions?: ReactNode; // e.g. save and share, shown under the headline numbers
};

// The results page: one big number first, then where it comes from,
// then the detail per workload, then how we got there.
export function ResultsView({ report, audience = "owner", headingRef, actions }: Props) {
  const savingShare = report.currentMonthly > 0 ? report.monthlySavings / report.currentMonthly : 0;
  const isLow = report.category === "low";
  const shared = audience === "shared";

  return (
    <section aria-labelledby="results-heading" className="flex flex-col gap-10">
      <header className="flex flex-col gap-3">
        <h2 id="results-heading" ref={headingRef} tabIndex={-1} className="text-sm font-semibold uppercase tracking-wide text-emerald-700 focus:outline-none dark:text-emerald-400">
          {shared ? "Shared report" : "Your results"}
        </h2>
        {isLow ? (
          <p className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {shared ? "This setup is already spending well." : "You're already spending well."}
          </p>
        ) : (
          <p className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {shared ? "This setup could save " : "You could save "}
            <span className="text-emerald-700 dark:text-emerald-400">{formatUSD(report.annualSavings)}</span> a year.
          </p>
        )}
        <p className="text-lg text-neutral-700 dark:text-neutral-300">
          {!isLow
            ? `That's ${formatUSD(report.monthlySavings)} a month, ${formatPercent(savingShare)} of today's bill, at the same quality ${shared ? "the team" : "you"} asked for.`
            : report.monthlySavings < 0.01
              ? `We didn't find any savings: ${shared ? "it's" : "you're"} already on the cheapest models that meet the quality needed.`
              : `We found ${formatUSD(report.monthlySavings)} a month in possible savings (${formatPercent(savingShare)} of the bill). That's probably not worth a migration.`}
        </p>
      </header>

      <dl className="grid grid-cols-1 divide-y divide-neutral-200 rounded-lg border border-neutral-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0 dark:divide-neutral-800 dark:border-neutral-800">
        <Stat label={shared ? "Spend today" : "You spend today"} value={formatUSD(report.currentMonthly)} />
        <Stat label="Optimised spend" value={formatUSD(report.optimisedMonthly)} />
        <Stat label="Monthly saving" value={formatUSD(report.monthlySavings)} accent />
      </dl>

      {report.category === "high" && (
        <aside aria-labelledby="meterline-heading" className="flex flex-col gap-2 rounded-lg bg-neutral-900 p-6 text-white dark:bg-neutral-100 dark:text-neutral-900">
          <h3 id="meterline-heading" className="text-lg font-semibold">
            Let Meterline capture this for you
          </h3>
          <p className="text-neutral-200 dark:text-neutral-700">
            Meterline&apos;s gateway routes every request to the cheapest model that can handle it, so you get
            these savings without rewriting your app. Committed capacity then takes another{" "}
            {formatPercent(COMMITMENT_DISCOUNT)} off{" "}
            {/* A tiny dollar figure next to a big saving undersells it, so we only show it when it matters. */}
            {report.commitmentMonthlySavings >= 100
              ? `: about ${formatUSD(report.commitmentMonthlySavings)} a month on top.`
              : "whatever you still spend."}
            {!shared && " Ask for a free call in the form below."}
          </p>
        </aside>
      )}

      {isLow && (
        <aside className="rounded-lg border border-neutral-200 p-6 dark:border-neutral-800">
          <h3 className="text-lg font-semibold">Nothing to fix right now</h3>
          <p className="mt-1 text-neutral-700 dark:text-neutral-300">
            Your models already match the quality you need, and the pricing levers don&apos;t add much at your
            volume. Prices drop often, so it&apos;s worth checking again in a few months.
          </p>
        </aside>
      )}

      {actions}

      <LeverBreakdown report={report} />

      <section aria-labelledby="workloads-heading" className="flex flex-col gap-6">
        <h3 id="workloads-heading" className="sr-only">
          Per workload
        </h3>
        {report.lines.map((result, index) => (
          <WorkloadResult key={result.line.id} result={result} index={index} />
        ))}
      </section>

      <details className="rounded-lg border border-neutral-200 p-4 text-sm dark:border-neutral-800">
        <summary className="cursor-pointer font-medium">How we calculated this</summary>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-neutral-700 dark:text-neutral-300">
          <li>Prices come from each provider&apos;s official pricing page, checked in December 2026.</li>
          <li>A model only counts as an option if its quality tier for your task meets what you asked for. Tiers come from public benchmarks.</li>
          <li>Prompt caching assumes 90% of your repeated prefix is read from cache, and only applies to prefixes of 1,024 tokens or more.</li>
          <li>Routing assumes {formatPercent(ROUTING_SHARE)} of requests are easy enough for a cheaper model. Research routers move far more.</li>
          <li>Batch pricing follows each provider&apos;s rules, including whether it stacks with caching.</li>
          <li>Meterline&apos;s {formatPercent(COMMITMENT_DISCOUNT)} commitment discount is shown separately and isn&apos;t included in your savings above.</li>
        </ul>
      </details>
    </section>
  );
}

function Stat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="p-4 sm:p-5">
      <dt className="text-sm text-neutral-600 dark:text-neutral-400">{label}</dt>
      <dd className={"mt-1 text-2xl font-semibold tabular-nums " + (accent ? "text-emerald-700 dark:text-emerald-400" : "")}>
        {value}
        <span className="text-base font-normal text-neutral-600 dark:text-neutral-400">/mo</span>
      </dd>
    </div>
  );
}
