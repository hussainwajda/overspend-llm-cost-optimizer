import { buildReport } from "@/lib/engine/optimize";
import { priceAlertEmail, reportEmail } from "@/lib/email/templates";
import type { EmailMessage } from "@/lib/email/resend";
import { leadSchema, type LeadInput } from "@/lib/leads/schema";
import { workloadSchema, type WorkloadLine } from "@/lib/workload";

// ---------------------------------------------------------------------------
// Storage interfaces. The real ones use Supabase (src/lib/db/reportStore.ts);
// tests use in-memory fakes.
// ---------------------------------------------------------------------------

export type SavedReport = { id: number; slug: string; lines: unknown; createdAt: string };

export type ReportStore = {
  countReportsSince(ipHash: string, since: Date): Promise<number>;
  createReport(slug: string, lines: WorkloadLine[], ipHash: string): Promise<void>;
  getReport(slug: string): Promise<SavedReport | null>;
};

export type NewLead = Omit<LeadInput, "slug" | "website"> & { reportId: number; ipHash: string };

export type LeadStore = {
  countLeadsSince(ipHash: string, since: Date): Promise<number>;
  countEmailsSince(email: string, since: Date): Promise<number>; // emails we sent to this address
  createLead(lead: NewLead): Promise<number>; // returns the lead id
  markEmailSent(id: number): Promise<void>;
};

const ONE_HOUR = 60 * 60 * 1000;
const ONE_DAY = 24 * ONE_HOUR;

// However many IPs someone uses, one address gets at most this many emails
// from us a day, so the form can't be used to flood a stranger's inbox.
export const MAX_EMAILS_PER_ADDRESS_PER_DAY = 3;

// ---------------------------------------------------------------------------
// Save a report (POST /api/reports)
// ---------------------------------------------------------------------------

export type SaveResult =
  | { ok: true; slug: string }
  | { ok: false; reason: "invalid_input" | "rate_limited" | "failed" };

export type SaveDeps = {
  store: ReportStore;
  limitPerHour: number;
  makeSlug: () => string;
  now: () => Date;
  log?: (message: string) => void;
};

export async function saveReport(body: unknown, ipHash: string, deps: SaveDeps): Promise<SaveResult> {
  const log = deps.log ?? console.error;

  // Never trust the browser: the lines are checked with the same schema as the form.
  const lines = workloadSchema.safeParse((body as { lines?: unknown } | null)?.lines);
  if (!lines.success) return { ok: false, reason: "invalid_input" };

  try {
    const since = new Date(deps.now().getTime() - ONE_HOUR);
    if ((await deps.store.countReportsSince(ipHash, since)) >= deps.limitPerHour) {
      return { ok: false, reason: "rate_limited" };
    }

    // A clash between two random 72-bit slugs is practically impossible,
    // but if the database rejects a duplicate we simply try a new one.
    for (let attempt = 0; attempt < 3; attempt++) {
      const slug = deps.makeSlug();
      try {
        await deps.store.createReport(slug, lines.data, ipHash);
        return { ok: true, slug };
      } catch (error) {
        if (attempt === 2) throw error;
      }
    }
  } catch (error) {
    log(`reports: store error: ${String(error)}`);
  }
  return { ok: false, reason: "failed" };
}

// ---------------------------------------------------------------------------
// Submit a lead (POST /api/leads): store it, then email the report link
// ---------------------------------------------------------------------------

export type LeadResult =
  | { ok: true; emailSent: boolean }
  | { ok: false; reason: "invalid_input" | "rate_limited" | "not_found" | "failed" };

export type LeadDeps = {
  reports: ReportStore;
  leads: LeadStore;
  sendEmail: ((message: EmailMessage) => Promise<void>) | null; // null when email isn't configured
  reportUrl: (slug: string) => string;
  limitPerHour: number;
  now: () => Date;
  log?: (message: string) => void;
};

export async function submitLead(body: unknown, ipHash: string, deps: LeadDeps): Promise<LeadResult> {
  const log = deps.log ?? console.error;

  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) return { ok: false, reason: "invalid_input" };
  const lead = parsed.data;

  // Honeypot filled in: almost certainly a bot. Pretend it worked so the bot
  // learns nothing, but store nothing and send nothing.
  if (lead.website) {
    log("leads: honeypot filled, ignored");
    return { ok: true, emailSent: true };
  }

  let leadId: number;
  let lines: WorkloadLine[];
  let addressAtLimit: boolean;
  try {
    const now = deps.now().getTime();
    if ((await deps.leads.countLeadsSince(ipHash, new Date(now - ONE_HOUR))) >= deps.limitPerHour) {
      return { ok: false, reason: "rate_limited" };
    }
    addressAtLimit =
      (await deps.leads.countEmailsSince(lead.email, new Date(now - ONE_DAY))) >= MAX_EMAILS_PER_ADDRESS_PER_DAY;

    const saved = await deps.reports.getReport(lead.slug);
    const savedLines = saved ? workloadSchema.safeParse(saved.lines) : null;
    if (!saved || !savedLines?.success) return { ok: false, reason: "not_found" };
    lines = savedLines.data;

    leadId = await deps.leads.createLead({
      reportId: saved.id,
      kind: lead.kind,
      email: lead.email,
      company: lead.company,
      role: lead.role,
      spendBand: lead.spendBand,
      // Only people who saw the Meterline offer (report emails) can ask for a call.
      wantsCall: lead.kind === "report" && lead.wantsCall,
      ipHash,
    });
  } catch (error) {
    log(`leads: store error: ${String(error)}`);
    return { ok: false, reason: "failed" };
  }

  // The lead is saved. A failed email is reported back, but isn't an error:
  // the page shows the link instead.
  if (!deps.sendEmail) {
    log("leads: email not configured, skipped");
    return { ok: true, emailSent: false };
  }
  if (addressAtLimit) {
    log("leads: address already had its emails for today, skipped");
    return { ok: true, emailSent: false }; // the page still shows the link
  }

  const url = deps.reportUrl(lead.slug);
  const content =
    lead.kind === "price_alert"
      ? priceAlertEmail(url)
      : reportEmail(url, buildReport(lines), lead.kind === "report" && lead.wantsCall);

  try {
    await deps.sendEmail({ to: lead.email, ...content, idempotencyKey: `lead-${leadId}` });
  } catch (error) {
    log(`leads: email error: ${String(error)}`);
    return { ok: true, emailSent: false };
  }

  await deps.leads.markEmailSent(leadId).catch((error) => {
    log(`leads: could not mark email as sent: ${String(error)}`);
  });
  return { ok: true, emailSent: true };
}
