import { readJsonBody } from "@/lib/abuse/body";
import { requestIpHash } from "@/lib/abuse/ip";
import { createLeadStore, createReportStore } from "@/lib/db/reportStore";
import { getSupabaseAdmin } from "@/lib/db/supabase";
import { sendWithResend } from "@/lib/email/resend";
import { getEmailEnv, getShareEnv } from "@/lib/env";
import { submitLead, type LeadResult } from "@/lib/reports/handle";
import { reportUrl } from "@/lib/site";

// POST /api/leads  { slug, kind, email, company?, role?, spendBand?, wantsCall?, website? }
// Stores the email against a saved report and sends the report link.
// Asked for only after the visitor has seen their results.

const MAX_BODY_BYTES = 5_000;

const STATUS: Record<Extract<LeadResult, { ok: false }>["reason"], number> = {
  invalid_input: 400,
  rate_limited: 429,
  not_found: 404,
  failed: 500,
};

export async function POST(request: Request) {
  let env;
  let db;
  try {
    env = getShareEnv();
    db = getSupabaseAdmin();
  } catch (error) {
    console.error(`leads: bad configuration: ${String(error)}`);
    return Response.json({ ok: false, reason: "failed" }, { status: 500 });
  }

  const email = getEmailEnv();
  const body = await readJsonBody(request, MAX_BODY_BYTES);

  const result = await submitLead(body, requestIpHash(request, env.IP_HASH_SALT), {
    reports: createReportStore(db),
    leads: createLeadStore(db),
    sendEmail: email
      ? (message) => sendWithResend(message, { apiKey: email.RESEND_API_KEY, from: email.EMAIL_FROM })
      : null,
    reportUrl,
    limitPerHour: env.RATE_LIMIT_LEADS_PER_HOUR,
    now: () => new Date(),
  });

  return Response.json(result, { status: result.ok ? 200 : STATUS[result.reason] });
}
