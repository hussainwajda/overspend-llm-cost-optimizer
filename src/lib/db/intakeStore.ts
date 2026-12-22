import type { SupabaseClient } from "@supabase/supabase-js";
import type { IntakeStore } from "@/lib/intake/handle";

// The intake_requests table (see supabase/schema.sql) has one row per AI call:
// a hashed IP, the cost in dollars and a timestamp. That's enough for both
// the per-IP hourly limit and the daily spend cap.
export function createIntakeStore(db: SupabaseClient): IntakeStore {
  return {
    async countRequestsSince(ipHash, since) {
      const { count, error } = await db
        .from("intake_requests")
        .select("id", { count: "exact", head: true })
        .eq("ip_hash", ipHash)
        .gte("created_at", since.toISOString());
      if (error) throw error;
      return count ?? 0;
    },

    async spendSince(since) {
      // Summed here rather than in SQL: the daily cap keeps this to a few
      // hundred rows at most.
      const { data, error } = await db
        .from("intake_requests")
        .select("cost_usd")
        .gte("created_at", since.toISOString());
      if (error) throw error;
      return (data ?? []).reduce((sum, row) => sum + Number(row.cost_usd), 0);
    },

    async recordRequest(ipHash, costUsd) {
      const { data, error } = await db
        .from("intake_requests")
        .insert({ ip_hash: ipHash, cost_usd: costUsd })
        .select("id")
        .single();
      if (error) throw error;
      return data.id as number;
    },

    async updateCost(id, costUsd) {
      const { error } = await db.from("intake_requests").update({ cost_usd: costUsd }).eq("id", id);
      if (error) throw error;
    },
  };
}
