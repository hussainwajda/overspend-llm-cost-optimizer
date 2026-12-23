import type { SupabaseClient } from "@supabase/supabase-js";
import { dbError } from "./errors";
import type { LeadStore, ReportStore } from "@/lib/reports/handle";

// Supabase versions of the report and lead stores. Tables are defined in
// supabase/schema.sql. Each function is one query.

export function createReportStore(db: SupabaseClient): ReportStore {
  return {
    async countReportsSince(ipHash, since) {
      const { count, error } = await db
        .from("reports")
        .select("id", { count: "exact", head: true })
        .eq("ip_hash", ipHash)
        .gte("created_at", since.toISOString());
      if (error) throw dbError(error);
      return count ?? 0;
    },

    async createReport(slug, lines, ipHash) {
      const { error } = await db.from("reports").insert({ slug, lines, ip_hash: ipHash });
      if (error) throw dbError(error);
    },

    async getReport(slug) {
      // Only public columns: the share page must never be able to read a lead.
      const { data, error } = await db
        .from("reports")
        .select("id, slug, lines, created_at")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw dbError(error);
      if (!data) return null;
      return { id: data.id as number, slug: data.slug as string, lines: data.lines, createdAt: data.created_at as string };
    },
  };
}

export function createLeadStore(db: SupabaseClient): LeadStore {
  return {
    async countLeadsSince(ipHash, since) {
      const { count, error } = await db
        .from("leads")
        .select("id", { count: "exact", head: true })
        .eq("ip_hash", ipHash)
        .gte("created_at", since.toISOString());
      if (error) throw dbError(error);
      return count ?? 0;
    },

    async countEmailsSince(email, since) {
      const { count, error } = await db
        .from("leads")
        .select("id", { count: "exact", head: true })
        .eq("email", email)
        .not("email_sent_at", "is", null)
        .gte("created_at", since.toISOString());
      if (error) throw dbError(error);
      return count ?? 0;
    },

    async createLead(lead) {
      const { data, error } = await db
        .from("leads")
        .insert({
          report_id: lead.reportId,
          kind: lead.kind,
          email: lead.email,
          company: lead.company ?? null,
          role: lead.role ?? null,
          spend_band: lead.spendBand ?? null,
          wants_call: lead.wantsCall,
          ip_hash: lead.ipHash,
        })
        .select("id")
        .single();
      if (error) throw dbError(error);
      return data.id as number;
    },

    async markEmailSent(id) {
      const { error } = await db
        .from("leads")
        .update({ email_sent_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw dbError(error);
    },
  };
}
