import type { IntakeEnv } from "@/lib/env";
import { getModel } from "@/lib/pricing/models";
import type { GeminiResult } from "./gemini";
import { parseIntakeResponse, type IntakeWorkload } from "./parse";
import { SYSTEM_PROMPT } from "./prompt";

export const MIN_DESCRIPTION_CHARS = 10;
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

// Where intake requests are recorded. The real one is Supabase
// (src/lib/db/intakeStore.ts); tests use an in-memory fake.
export type IntakeStore = {
  countRequestsSince(ipHash: string, since: Date): Promise<number>;
  spendSince(since: Date): Promise<number>;
  recordRequest(ipHash: string, costUsd: number): Promise<number>; // returns the row id
  updateCost(id: number, costUsd: number): Promise<void>;
};

export type IntakeDeps = {
  env: IntakeEnv;
  store: IntakeStore;
  callModel: (userMessage: string) => Promise<GeminiResult>;
  buildUserMessage: (description: string) => string;
  now: () => Date;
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

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export async function handleIntake(
  description: string,
  ipHash: string,
  deps: IntakeDeps,
): Promise<IntakeResult> {
  const { env, store, now, log = console.error } = deps;
  const text = description.trim();

  if (text.length < MIN_DESCRIPTION_CHARS || text.length > env.INTAKE_MAX_CHARS) {
    return { ok: false, reason: "invalid_input" };
  }

  const estimate = estimateCostUsd(env.GEMINI_MODEL, text);
  let requestId: number;

  // 1. Limits. If the database can't be reached we fail closed:
  //    no limits means no AI call, and the user falls back to the form.
  try {
    const oneHourAgo = new Date(now().getTime() - 60 * 60 * 1000);
    const recent = await store.countRequestsSince(ipHash, oneHourAgo);
    if (recent >= env.RATE_LIMIT_INTAKE_PER_HOUR) return { ok: false, reason: "rate_limited" };

    const spentToday = await store.spendSince(startOfUtcDay(now()));
    if (spentToday + estimate > env.LLM_DAILY_CAP_USD) return { ok: false, reason: "cap_reached" };

    // Record the worst-case cost before calling, so parallel requests can't
    // all slip under the cap at once. It's corrected to the real cost below.
    requestId = await store.recordRequest(ipHash, estimate);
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
