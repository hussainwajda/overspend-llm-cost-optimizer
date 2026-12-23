import { describe, expect, it } from "vitest";
import type { EmailMessage } from "@/lib/email/resend";
import { makeLine } from "@/lib/test-helpers";
import type { WorkloadLine } from "@/lib/workload";
import { MAX_EMAILS_PER_ADDRESS_PER_DAY, saveReport, submitLead, type LeadDeps, type LeadStore, type NewLead, type ReportStore, type SaveDeps } from "./handle";

const SLUG = "Abc123_xyz-9";
const lines: WorkloadLine[] = [makeLine({ modelId: "gpt-6.3-astra", requestsPerMonth: 40_000, avgInputTokens: 3_000, avgOutputTokens: 400, quality: "good-enough", cachedPrefixShare: 0.7 })];

// In-memory stand-ins for the Supabase tables.
function fakeReports() {
  const rows: { id: number; slug: string; lines: unknown; ipHash: string; at: Date }[] = [];
  const store: ReportStore = {
    async countReportsSince(ipHash, since) {
      return rows.filter((r) => r.ipHash === ipHash && r.at >= since).length;
    },
    async createReport(slug, l, ipHash) {
      if (rows.some((r) => r.slug === slug)) throw new Error("duplicate key value violates unique constraint");
      rows.push({ id: rows.length + 1, slug, lines: l, ipHash, at: new Date() });
    },
    async getReport(slug) {
      const row = rows.find((r) => r.slug === slug);
      return row ? { id: row.id, slug: row.slug, lines: row.lines, createdAt: row.at.toISOString() } : null;
    },
  };
  return { store, rows };
}

function fakeLeads() {
  const rows: (NewLead & { id: number; at: Date; emailSent: boolean })[] = [];
  const store: LeadStore = {
    async countLeadsSince(ipHash, since) {
      return rows.filter((r) => r.ipHash === ipHash && r.at >= since).length;
    },
    async countEmailsSince(email, since) {
      return rows.filter((r) => r.email === email && r.emailSent && r.at >= since).length;
    },
    async createLead(lead) {
      rows.push({ ...lead, id: rows.length + 1, at: new Date(), emailSent: false });
      return rows.length;
    },
    async markEmailSent(id) {
      rows[id - 1].emailSent = true;
    },
  };
  return { store, rows };
}

function saveDeps(overrides: Partial<SaveDeps> = {}): SaveDeps {
  return { store: fakeReports().store, limitPerHour: 3, makeSlug: () => SLUG, now: () => new Date(), log: () => {}, ...overrides };
}

async function reportsWithOne() {
  const reports = fakeReports();
  await reports.store.createReport(SLUG, lines, "someone");
  return reports;
}

function leadDeps(reports: ReportStore, overrides: Partial<LeadDeps> = {}) {
  const leads = fakeLeads();
  const sent: EmailMessage[] = [];
  const deps: LeadDeps = {
    reports,
    leads: leads.store,
    sendEmail: async (message) => { sent.push(message); },
    reportUrl: (slug) => `https://overspend.test/r/${slug}`,
    limitPerHour: 2,
    now: () => new Date(),
    log: () => {},
    ...overrides,
  };
  return { deps, leadRows: leads.rows, sent };
}

const validLead = { slug: SLUG, kind: "report", email: "Dev@Example.com", company: "Acme Inc", wantsCall: true };

describe("saveReport", () => {
  it("saves validated lines and returns the slug", async () => {
    const { store, rows } = fakeReports();
    expect(await saveReport({ lines }, "ip-a", saveDeps({ store }))).toEqual({ ok: true, slug: SLUG });
    expect(rows[0].lines).toEqual(lines);
  });

  it("rejects lines the form would reject (unknown model, 11 lines, missing body)", async () => {
    const d = saveDeps();
    expect(await saveReport({ lines: [{ ...lines[0], modelId: "gpt-99" }] }, "ip-a", d)).toMatchObject({ ok: false, reason: "invalid_input" });
    expect(await saveReport({ lines: Array(11).fill(lines[0]) }, "ip-a", d)).toMatchObject({ ok: false, reason: "invalid_input" });
    expect(await saveReport(null, "ip-a", d)).toMatchObject({ ok: false, reason: "invalid_input" });
  });

  it("rate-limits report creation per IP", async () => {
    const { store } = fakeReports();
    let n = 0;
    const d = saveDeps({ store, makeSlug: () => `slug${String(n++).padStart(8, "0")}` });
    for (let i = 0; i < 3; i++) expect((await saveReport({ lines }, "ip-a", d)).ok).toBe(true);
    expect(await saveReport({ lines }, "ip-a", d)).toEqual({ ok: false, reason: "rate_limited" });
    expect((await saveReport({ lines }, "ip-b", d)).ok).toBe(true);
  });

  it("tries a new slug if the first one is already taken", async () => {
    const reports = await reportsWithOne();
    const slugs = [SLUG, "Fresh_slug01"];
    const result = await saveReport({ lines }, "ip-a", saveDeps({ store: reports.store, makeSlug: () => slugs.shift()! }));
    expect(result).toEqual({ ok: true, slug: "Fresh_slug01" });
  });
});

describe("submitLead", () => {
  it("stores the lead, emails the report link and marks it sent", async () => {
    const reports = await reportsWithOne();
    const { deps, leadRows, sent } = leadDeps(reports.store);
    expect(await submitLead(validLead, "ip-a", deps)).toEqual({ ok: true, emailSent: true });

    expect(leadRows[0]).toMatchObject({ reportId: 1, kind: "report", email: "dev@example.com", company: "Acme Inc", wantsCall: true, emailSent: true });
    expect(sent[0].to).toBe("dev@example.com");
    expect(sent[0].text).toContain(`https://overspend.test/r/${SLUG}`);
    expect(sent[0].idempotencyKey).toBe("lead-1");
  });

  it("never puts the company name in the email", async () => {
    const reports = await reportsWithOne();
    const { deps, sent } = leadDeps(reports.store);
    await submitLead(validLead, "ip-a", deps);
    expect(sent[0].html).not.toContain("Acme");
    expect(sent[0].text).not.toContain("Acme");
  });

  it("silently ignores a bot that fills in the hidden honeypot field", async () => {
    const reports = await reportsWithOne();
    const { deps, leadRows, sent } = leadDeps(reports.store);
    expect(await submitLead({ ...validLead, website: "http://spam.example" }, "ip-a", deps)).toEqual({ ok: true, emailSent: true });
    expect(leadRows).toHaveLength(0);
    expect(sent).toHaveLength(0);
  });

  it("rate-limits signups per IP", async () => {
    const reports = await reportsWithOne();
    const { deps } = leadDeps(reports.store);
    expect((await submitLead(validLead, "ip-a", deps)).ok).toBe(true);
    expect((await submitLead(validLead, "ip-a", deps)).ok).toBe(true);
    expect(await submitLead(validLead, "ip-a", deps)).toEqual({ ok: false, reason: "rate_limited" });
  });

  it("sends one address at most 3 emails a day, however many IPs ask", async () => {
    const reports = await reportsWithOne();
    const { deps, leadRows, sent } = leadDeps(reports.store);
    const results = [];
    for (let i = 0; i < 5; i++) results.push(await submitLead(validLead, `ip-${i}`, deps));
    expect(sent).toHaveLength(MAX_EMAILS_PER_ADDRESS_PER_DAY);
    expect(results.slice(3)).toEqual([{ ok: true, emailSent: false }, { ok: true, emailSent: false }]);
    expect(leadRows).toHaveLength(5); // still saved, and the page shows the link instead
  });

  it("refuses a lead for a report that doesn't exist", async () => {
    const { deps } = leadDeps(fakeReports().store);
    expect(await submitLead(validLead, "ip-a", deps)).toEqual({ ok: false, reason: "not_found" });
  });

  it("keeps the lead when the email fails, and says the email wasn't sent", async () => {
    const reports = await reportsWithOne();
    const { deps, leadRows } = leadDeps(reports.store, { sendEmail: async () => { throw new Error("Resend returned 403"); } });
    expect(await submitLead(validLead, "ip-a", deps)).toEqual({ ok: true, emailSent: false });
    expect(leadRows).toHaveLength(1);
    expect(leadRows[0].emailSent).toBe(false);
  });

  it("only records a call request on report emails, not price alerts", async () => {
    const reports = await reportsWithOne();
    const { deps, leadRows, sent } = leadDeps(reports.store);
    await submitLead({ ...validLead, kind: "price_alert", wantsCall: true }, "ip-a", deps);
    expect(leadRows[0].wantsCall).toBe(false);
    expect(sent[0].subject).toMatch(/price alerts/);
  });

  it("rejects a bad email address or an invalid slug", async () => {
    const reports = await reportsWithOne();
    const { deps } = leadDeps(reports.store);
    expect(await submitLead({ ...validLead, email: "not-an-email" }, "ip-a", deps)).toEqual({ ok: false, reason: "invalid_input" });
    expect(await submitLead({ ...validLead, slug: "../../etc" }, "ip-a", deps)).toEqual({ ok: false, reason: "invalid_input" });
  });
});
