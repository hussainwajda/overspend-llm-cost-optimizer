import type { SupabaseClient } from "@supabase/supabase-js";
import { dbError } from "./errors";
import type { IntakeStore } from "@/lib/intake/handle";

// The intake_requests table (see supabase/schema.sql) has one row per AI call:
// a hashed IP, the cost in dollars and a timestamp. That's enough for both
// the per-IP hourly limit and the daily spend cap.
export function createIntakeStore(db: SupabaseClient): IntakeStore {
  return {
    async reserve(ipHash, costUsd, limits) {
      // One call to a database function that checks both limits and inserts
      // the row under a lock. See reserve_intake_request in schema.sql.
      const { data, error } = await db.rpc("reserve_intake_request", {
        p_ip_hash: ipHash,
        p_cost_usd: costUsd,
        p_hourly_limit: limits.perHour,
        p_daily_cap_usd: limits.dailyCapUsd,
      });
      if (error) throw dbError(error);

      const id = Number(data);
      if (id === -1) return { ok: false, reason: "rate_limited" };
      if (id === -2) return { ok: false, reason: "cap_reached" };
      if (!Number.isInteger(id) || id <= 0) throw new Error(`unexpected reserve result: ${String(data)}`);
      return { ok: true, id };
    },

    async updateCost(id, costUsd) {
      const { error } = await db.from("intake_requests").update({ cost_usd: costUsd }).eq("id", id);
      if (error) throw dbError(error);
    },
  };
}
