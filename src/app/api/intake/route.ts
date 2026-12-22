import { z } from "zod";
import { readJsonBody } from "@/lib/abuse/body";
import { requestIpHash } from "@/lib/abuse/ip";
import { getSupabaseAdmin } from "@/lib/db/supabase";
import { createIntakeStore } from "@/lib/db/intakeStore";
import { getIntakeEnv, isIntakeEnabled } from "@/lib/env";
import { callGemini } from "@/lib/intake/gemini";
import { handleIntake, type IntakeFailure, type IntakeResult } from "@/lib/intake/handle";
import { buildUserMessage, RESPONSE_SCHEMA, SYSTEM_PROMPT } from "@/lib/intake/prompt";

// POST /api/intake  { description: string }
// Turns a plain-English description into workload lines for the user to review.
// The browser never sees the API key, the prompt or any provider error.

const bodySchema = z.object({ description: z.string() });

const STATUS: Record<IntakeFailure, number> = {
  disabled: 503,
  invalid_input: 400,
  rate_limited: 429,
  cap_reached: 503,
  no_workloads: 422,
  failed: 502,
};

function reply(result: IntakeResult) {
  return Response.json(result, { status: result.ok ? 200 : STATUS[result.reason] });
}

export async function POST(request: Request) {
  if (!isIntakeEnabled()) return reply({ ok: false, reason: "disabled" });

  let env;
  try {
    env = getIntakeEnv();
  } catch (error) {
    console.error(`intake: bad configuration: ${String(error)}`);
    return reply({ ok: false, reason: "disabled" });
  }

  // 2,000 characters of text is well under 10 KB; anything bigger is refused unread.
  const body = bodySchema.safeParse(await readJsonBody(request, 10_000));
  if (!body.success) return reply({ ok: false, reason: "invalid_input" });

  const ipHash = requestIpHash(request, env.IP_HASH_SALT);

  let store;
  try {
    store = createIntakeStore(getSupabaseAdmin());
  } catch (error) {
    console.error(`intake: database not configured: ${String(error)}`);
    return reply({ ok: false, reason: "failed" });
  }

  const result = await handleIntake(body.data.description, ipHash, {
    env,
    store,
    callModel: (userMessage) =>
      callGemini({
        apiKey: env.GEMINI_API_KEY,
        model: env.GEMINI_MODEL,
        systemPrompt: SYSTEM_PROMPT,
        userMessage,
        schema: RESPONSE_SCHEMA,
      }),
    buildUserMessage,
    now: () => new Date(),
    makeId: () => `line-${crypto.randomUUID()}`,
  });

  return reply(result);
}
