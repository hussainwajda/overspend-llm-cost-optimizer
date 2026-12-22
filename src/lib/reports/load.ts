import "server-only";
import { cacheLife } from "next/cache";
import { createReportStore } from "@/lib/db/reportStore";
import { getSupabaseAdmin } from "@/lib/db/supabase";
import { workloadSchema, type WorkloadLine } from "@/lib/workload";
import { isValidSlug } from "./slug";

export type SharedReport = { slug: string; lines: WorkloadLine[]; createdAt: string };

// Loads a saved report for its public page and Open Graph image.
// A saved report never changes, so the result is cached by slug ("use cache"):
// the database is asked once per report, and every later visit or link
// preview is served from the cache. Only public columns are read.
export async function loadSharedReport(slug: string): Promise<SharedReport | null> {
  "use cache";
  cacheLife("max");

  if (!isValidSlug(slug)) return null;

  const row = await createReportStore(getSupabaseAdmin()).getReport(slug);
  if (!row) return null;

  // Re-check what came out of the database: an old or edited row shouldn't break the page.
  const lines = workloadSchema.safeParse(row.lines);
  return lines.success ? { slug: row.slug, lines: lines.data, createdAt: row.createdAt } : null;
}
