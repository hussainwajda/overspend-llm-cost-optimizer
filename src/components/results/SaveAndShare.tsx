"use client";

import { useState, type FormEvent } from "react";
import { SelectField, TextField } from "@/components/estimator/fields";
import type { Report } from "@/lib/engine/optimize";
import { ROLES, SPEND_BANDS, type LeadKind } from "@/lib/leads/schema";
import type { LeadResult } from "@/lib/reports/handle";
import { sharePostText } from "@/lib/reports/shareText";
import type { WorkloadLine } from "@/lib/workload";
import { ShareButtons } from "./ShareButtons";

type Props = {
  lines: WorkloadLine[];
  report: Report;
};

type Saved = { slug: string; url: string };
type LeadStatus =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "done"; message: string; showLink: boolean }
  | { kind: "error"; message: string };

const LEAD_ERRORS: Record<Extract<LeadResult, { ok: false }>["reason"], string> = {
  invalid_input: "Check your email address and try again.",
  rate_limited: "Too many signups from your network in the last hour. Please try again later.",
  not_found: "We couldn't find your saved report. Please try again.",
  failed: "Something went wrong on our side. Please try again in a minute.",
};

// "Save and share", shown under the headline numbers once someone has seen
// their results (the brief: email is asked for only after the results).
// The report is saved the first time it's needed, for a link or an email.
export function SaveAndShare({ lines, report }: Props) {
  const [saved, setSaved] = useState<Saved | null>(null);
  const [linkStatus, setLinkStatus] = useState<"idle" | "saving" | "error">("idle");

  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [wantsCall, setWantsCall] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot, see below
  const [leadStatus, setLeadStatus] = useState<LeadStatus>({ kind: "idle" });

  const isLow = report.category === "low";
  const isHigh = report.category === "high";
  const leadKind: LeadKind = isLow ? "price_alert" : "report";

  async function ensureSaved(): Promise<Saved | null> {
    if (saved) return saved;
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines }),
      });
      const data = await response.json();
      if (!data.ok) return null;
      const result = { slug: data.slug as string, url: data.url as string };
      setSaved(result);
      return result;
    } catch {
      return null;
    }
  }

  async function createLink() {
    setLinkStatus("saving");
    setLinkStatus((await ensureSaved()) ? "idle" : "error");
  }

  async function submitLead(event: FormEvent) {
    event.preventDefault();
    setLeadStatus({ kind: "sending" });

    const report = await ensureSaved();
    if (!report) {
      setLeadStatus({ kind: "error", message: "We couldn't save your report. Please try again." });
      return;
    }

    let result: LeadResult;
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: report.slug,
          kind: leadKind,
          email,
          company,
          role: role || undefined,
          spendBand: spendBand || undefined,
          wantsCall: isHigh && wantsCall,
          website,
        }),
      });
      result = (await response.json()) as LeadResult;
    } catch {
      result = { ok: false, reason: "failed" };
    }

    if (!result.ok) {
      setLeadStatus({ kind: "error", message: LEAD_ERRORS[result.reason] ?? LEAD_ERRORS.failed });
      return;
    }
    if (!result.emailSent) {
      setLeadStatus({
        kind: "done",
        message: "Saved. We couldn't send the email just now, so here's your link to keep:",
        showLink: true,
      });
      return;
    }
    setLeadStatus({
      kind: "done",
      message:
        leadKind === "price_alert"
          ? `You're on the list. We've sent a confirmation to ${email}.`
          : `Sent. Check your inbox at ${email} for your report link.`,
      showLink: false,
    });
  }

  const primaryButton =
    "rounded-md bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 disabled:opacity-60";

  return (
    <section
      aria-labelledby="save-share-heading"
      className="grid gap-8 rounded-lg border border-neutral-200 p-5 sm:p-6 md:grid-cols-2 dark:border-neutral-800"
    >
      <h3 id="save-share-heading" className="sr-only">
        Save and share
      </h3>

      {/* Share link */}
      <div className="flex flex-col gap-3">
        <h4 className="text-base font-semibold">Share these results</h4>
        <p className="text-sm text-neutral-700 dark:text-neutral-300">
          Get a public link with a preview card. It shows your workloads and savings, never your email or company.
        </p>
        {saved ? (
          <>
            <label htmlFor="share-url" className="sr-only">
              Share link
            </label>
            <input
              id="share-url"
              readOnly
              value={saved.url}
              onFocus={(event) => event.target.select()}
              className="w-full rounded-md border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            />
            <ShareButtons url={saved.url} postText={sharePostText(report)} />
          </>
        ) : (
          <div>
            <button type="button" onClick={createLink} disabled={linkStatus === "saving"} className={primaryButton}>
              {linkStatus === "saving" ? "Creating link…" : "Create a share link"}
            </button>
          </div>
        )}
        <p role="status" className="text-sm text-red-800 dark:text-red-300">
          {linkStatus === "error" ? "We couldn't create the link just now. Please try again." : ""}
        </p>
      </div>

      {/* Email capture */}
      <div className="flex flex-col gap-3 md:border-l md:border-neutral-200 md:pl-8 dark:md:border-neutral-800">
        <h4 className="text-base font-semibold">
          {isLow ? "Tell me when prices drop for my stack" : "Email me this report"}
        </h4>
        <p className="text-sm text-neutral-700 dark:text-neutral-300">
          {isLow
            ? "We'll email you only if a price change means your setup could cost noticeably less."
            : "Get the link in your inbox so you can come back to it or forward it to your team."}
        </p>

        {leadStatus.kind === "done" ? (
          <div role="status" className="flex flex-col gap-2 text-sm text-emerald-800 dark:text-emerald-300">
            <p>{leadStatus.message}</p>
            {saved && leadStatus.showLink && (
              <a href={saved.url} className="break-all font-medium underline">
                {saved.url}
              </a>
            )}
          </div>
        ) : (
          <form onSubmit={submitLead} className="flex flex-col gap-3">
            <TextField
              id="lead-email"
              label="Work email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={setEmail}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                id="lead-company"
                label="Company (optional)"
                autoComplete="organization"
                maxLength={100}
                value={company}
                onChange={setCompany}
              />
              <SelectField id="lead-role" label="Role (optional)" value={role} onChange={setRole}>
                <option value="">Prefer not to say</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </SelectField>
            </div>
            <SelectField
              id="lead-spend"
              label="Monthly LLM spend (optional)"
              value={spendBand}
              onChange={setSpendBand}
            >
              <option value="">Prefer not to say</option>
              {SPEND_BANDS.map((band) => (
                <option key={band} value={band}>
                  {band}
                </option>
              ))}
            </SelectField>

            {isHigh && (
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={wantsCall}
                  onChange={(event) => setWantsCall(event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-emerald-700"
                />
                <span>Yes, I&apos;d like a free call with Meterline about capturing these savings.</span>
              </label>
            )}

            {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
            <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
              <label htmlFor="lead-website">Leave this empty</label>
              <input
                id="lead-website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(event) => setWebsite(event.target.value)}
              />
            </div>

            <div>
              <button type="submit" disabled={leadStatus.kind === "sending"} className={primaryButton}>
                {leadStatus.kind === "sending" ? "Sending…" : isLow ? "Notify me" : "Email me the report"}
              </button>
            </div>
            <p role="status" className="text-sm text-red-800 dark:text-red-300">
              {leadStatus.kind === "error" ? leadStatus.message : ""}
            </p>
          </form>
        )}
      </div>
    </section>
  );
}
