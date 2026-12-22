import type { Report } from "@/lib/engine/optimize";
import { formatUSD } from "@/lib/format";

// The words used wherever a report is shared: page title, link preview,
// Open Graph image and the pre-filled post on X. Written once here so they
// always agree with each other.

export function shareHeadline(report: Report): string {
  if (report.category === "low") return "This LLM setup is already spending well";
  return `This LLM setup could save ${formatUSD(report.annualSavings)} a year`;
}

export function shareSummary(report: Report): string {
  return `${formatUSD(report.currentMonthly)}/mo today, ${formatUSD(report.optimisedMonthly)}/mo with the right models, caching and batch pricing.`;
}

export function sharePostText(report: Report): string {
  if (report.category === "low") {
    return "Checked our LLM API bill with Overspend: turns out we're already on the cheapest models that do the job.";
  }
  return `Just found out our LLM API bill could be ${formatUSD(report.annualSavings)} a year lower. Check yours free:`;
}
