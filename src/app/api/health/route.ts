import { connection } from "next/server";
import { dbError } from "@/lib/db/errors";
import { getSupabaseAdmin } from "@/lib/db/supabase";

// GET /api/health  ->  { ok: true } when the database answers.
// Called once a day by .github/workflows/keep-alive.yml, which also stops
// Supabase pausing the free-plan project after a week without activity.
export async function GET() {
  await connection(); // always run at request time, never at build time

  try {
    const { error } = await getSupabaseAdmin().from("reports").select("id").limit(1);
    if (error) throw dbError(error);
    return Response.json({ ok: true });
  } catch (error) {
    console.error(`health: ${String(error)}`);
    return Response.json({ ok: false }, { status: 503 });
  }
}
