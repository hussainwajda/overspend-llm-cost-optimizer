import type { IntakeEnv } from "@/lib/env";
import { getModel } from "@/lib/pricing/models";
import type { GeminiResult } from "./gemini";
import { parseIntakeResponse, type IntakeWorkload } from "./parse";
import { SYSTEM_PROMPT } from "./prompt";

const MIN_DESCRIPTION_CHARS = 10;
const MAX_OUTPUT_TOKENS = 4096;

export type IntakeFailure =
  | "disabled"
  | "invalid_input"
  | "rate_limited"
  | "cap_reached"
  | "no_workloads"
  | "failed";

export type IntakeResult =
  | { ok: true; workloads: IntakeWorkload[]; skipped: number }
  | { ok: false; reason: IntakeFailure };

export type Reservation =
  | { ok: true; id: number }
  | { ok: false; reason: "rate_limited" | "cap_reached" };

// Where intake requests are recorded. The real one is Supabase
// (src/lib/db/intakeStore.ts); tests use an in-memory fake.
export type IntakeStore = {
  // Checks the per-IP hourly limit and the daily cap, and records the request,
  // in one database step. Doing it in one step is what stops a burst of
  // parallel requests from all reading "under the cap" at the same moment.
  reserve(ipHash: string, costUsd: number, limits: { perHour: number; dailyCapUsd: number }): Promise<Reservation>;
  updateCost(id: number, costUsd: number): Promise<void>;
};

export type IntakeDeps = {
  env: IntakeEnv;
  store: IntakeStore;
  callModel: (userMessage: string) => Promise<GeminiResult>;
  buildUserMessage: (description: string) => string;
  makeId: () => string;
  log?: (message: string) => void;
};

// Dollar cost of one call, using our own price table. If the configured model
// isn't in the table, assume flagship prices so the cap stays safe.
export function callCostUsd(modelId: string, inputTokens: number, outputTokens: number): number {
  const model = getModel(modelId);
  const inputPerM = model?.inputPerM ?? 4;
  const outputPerM = model?.outputPerM ?? 20;
  return (inputTokens / 1_000_000) * inputPerM + (outputTokens / 1_000_000) * outputPerM;
}

// Worst-case cost of a call before we make it: about 3 characters per token
// for the input, and the full output allowance.
export function estimateCostUsd(modelId: string, description: string): number {
  const inputTokens = Math.ceil((SYSTEM_PROMPT.length + description.length) / 3);
  return callCostUsd(modelId, inputTokens, MAX_OUTPUT_TOKENS);
}

export async function handleIntake(
  description: string,
  ipHash: string,
  deps: IntakeDeps,
): Promise<IntakeResult> {
  const { env, store, log = console.error } = deps;
  const text = description.trim();

  if (text.length < MIN_DESCRIPTION_CHARS || text.length > env.INTAKE_MAX_CHARS) {
    return { ok: false, reason: "invalid_input" };
  }

  // 1. Limits. We reserve the worst-case cost before calling the model and
  //    correct it to the real cost afterwards. If the database can't be
  //    reached we fail closed: no limits means no AI call, and the user
  //    falls back to the form.
  const estimate = estimateCostUsd(env.GEMINI_MODEL, text);
  let requestId: number;
  try {
    const reservation = await store.reserve(ipHash, estimate, {
      perHour: env.RATE_LIMIT_INTAKE_PER_HOUR,
      dailyCapUsd: env.LLM_DAILY_CAP_USD,
    });
    if (!reservation.ok) return reservation;
    requestId = reservation.id;
  } catch (error) {
    log(`intake: store error: ${String(error)}`);
    return { ok: false, reason: "failed" };
  }

  // 2. The model call. Any failure falls back to the manual form.
  let result: GeminiResult;
  try {
    result = await deps.callModel(deps.buildUserMessage(text));
  } catch (error) {
    log(`intake: model error: ${String(error)}`);
    return { ok: false, reason: "failed" }; // the estimate stays recorded: we may still be billed
  }

  const actualCost = callCostUsd(env.GEMINI_MODEL, result.usage.inputTokens, result.usage.outputTokens);
  await store.updateCost(requestId, actualCost).catch((error) => {
    log(`intake: could not update cost: ${String(error)}`); // the higher estimate stays, which is safe
  });

  // 3. Validate what came back.
  const parsed = parseIntakeResponse(result.text, deps.makeId);
  if (!parsed.ok) {
    log(`intake: unusable model output (${parsed.reason})`);
    return { ok: false, reason: "failed" };
  }
  if (parsed.workloads.length === 0) return { ok: false, reason: "no_workloads" };

  return { ok: true, workloads: parsed.workloads, skipped: parsed.skipped };
}
