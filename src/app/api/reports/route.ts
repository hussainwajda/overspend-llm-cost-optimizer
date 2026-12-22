import { readJsonBody } from "@/lib/abuse/body";
import { requestIpHash } from "@/lib/abuse/ip";
import { createReportStore } from "@/lib/db/reportStore";
import { getSupabaseAdmin } from "@/lib/db/supabase";
import { getShareEnv } from "@/lib/env";
import { saveReport, type SaveResult } from "@/lib/reports/handle";
import { newSlug } from "@/lib/reports/slug";
import { reportUrl } from "@/lib/site";

// POST /api/reports  { lines: WorkloadLine[] }  ->  { ok, slug, url }
// Saves the workload so the results get their own public URL.

const MAX_BODY_BYTES = 20_000; // 10 workload lines are about 3 KB

const STATUS: Record<Extract<SaveResult, { ok: false }>["reason"], number> = {
  invalid_input: 400,
  rate_limited: 429,
  failed: 500,
};

export async function POST(request: Request) {
  let env;
  let store;
  try {
    env = getShareEnv();
    store = createReportStore(getSupabaseAdmin());
  } catch (error) {
    console.error(`reports: bad configuration: ${String(error)}`);
    return Response.json({ ok: false, reason: "failed" }, { status: 500 });
  }

  const body = await readJsonBody(request, MAX_BODY_BYTES);
  const result = await saveReport(body, requestIpHash(request, env.IP_HASH_SALT), {
    store,
    limitPerHour: env.RATE_LIMIT_REPORTS_PER_HOUR,
    makeSlug: newSlug,
    now: () => new Date(),
  });

  if (!result.ok) return Response.json(result, { status: STATUS[result.reason] });
  return Response.json({ ok: true, slug: result.slug, url: reportUrl(result.slug) }, { status: 201 });
}
