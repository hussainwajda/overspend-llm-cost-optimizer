import type { Report } from "@/lib/engine/optimize";
import { formatUSD } from "@/lib/format";

export type EmailContent = { subject: string; html: string; text: string };

// Emails contain only numbers we calculated and a link we built. Nothing the
// visitor typed (company name, workload names) goes into them, so there is no
// way to inject content into a message sent from our domain.

const wrapper = (body: string) => `<!doctype html>
<html><body style="margin:0;padding:24px;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;color:#171717">
<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:8px;padding:28px">
<p style="margin:0 0 16px;font-size:13px;font-weight:bold;letter-spacing:0.05em;color:#047857">OVERSPEND</p>
${body}
<p style="margin:28px 0 0;font-size:12px;color:#525252">You're getting this because you asked Overspend to send it. We don't send newsletters.</p>
</div></body></html>`;

const button = (url: string, label: string) =>
  `<p style="margin:24px 0"><a href="${url}" style="display:inline-block;background:#047857;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:6px">${label}</a></p>`;

export function reportEmail(url: string, report: Report, wantsCall: boolean): EmailContent {
  const isLow = report.category === "low";
  const subject = isLow
    ? "Your LLM cost report from Overspend"
    : `Your LLM cost report: save ${formatUSD(report.annualSavings)} a year`;

  const headline = isLow
    ? "Good news: your setup is already spending well."
    : `You could save ${formatUSD(report.annualSavings)} a year.`;
  const numbers = `Today: ${formatUSD(report.currentMonthly)}/month. Optimised: ${formatUSD(report.optimisedMonthly)}/month.`;
  const callNote = wantsCall
    ? "Thanks for asking about a call. Someone from Meterline will email you to find a time."
    : "";

  const html = wrapper(`
<h1 style="margin:0 0 8px;font-size:22px">${headline}</h1>
<p style="margin:0;font-size:15px">${numbers}</p>
${button(url, "Open your report")}
<p style="margin:0;font-size:14px;color:#404040">The link works for anyone you share it with. It shows your workloads and savings, never your email.</p>
${callNote ? `<p style="margin:16px 0 0;font-size:14px">${callNote}</p>` : ""}`);

  const text = [headline, numbers, "", `Open your report: ${url}`, "", callNote].filter(Boolean).join("\n");
  return { subject, html, text };
}

export function priceAlertEmail(url: string): EmailContent {
  const subject = "You're on the list: LLM price alerts from Overspend";
  const html = wrapper(`
<h1 style="margin:0 0 8px;font-size:22px">You're on the list.</h1>
<p style="margin:0;font-size:15px">We'll email you if a price change means your stack could cost noticeably less. Nothing else.</p>
${button(url, "See your report")}`);
  const text = `You're on the list.\nWe'll email you if a price change means your stack could cost noticeably less.\n\nYour report: ${url}`;
  return { subject, html, text };
}
