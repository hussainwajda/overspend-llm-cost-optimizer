import { describe, expect, it } from "vitest";
import type { IntakeEnv } from "@/lib/env";
import { GeminiError, type GeminiResult } from "./gemini";
import { callCostUsd, estimateCostUsd, handleIntake, type IntakeDeps, type IntakeStore } from "./handle";

const env: IntakeEnv = {
  INTAKE_ENABLED: "true",
  GEMINI_API_KEY: "test-key",
  GEMINI_MODEL: "gemini-3.8-flash", // $0.75 in / $3.75 out per 1M tokens
  LLM_DAILY_CAP_USD: 2,
  INTAKE_MAX_CHARS: 2000,
  RATE_LIMIT_INTAKE_PER_HOUR: 3,
  IP_HASH_SALT: "a-test-salt-of-16+chars",
};

const DESCRIPTION = "Support bot on GPT-4-class models, about 40k chats a month with a long system prompt.";

const validOutput = JSON.stringify({
  workloads: [
    {
      label: "Support bot",
      modelId: "gpt-6.3-astra",
      requestCount: 40000,
      requestPeriod: "month",
      avgInputTokens: 1500,
      avgOutputTokens: 300,
      taskType: "chat",
      quality: "good-enough",
      cachedPrefixPercent: 70,
      batchablePercent: 0,
      inferredFields: ["modelId", "avgInputTokens", "avgOutputTokens"],
    },
  ],
});

// In-memory stand-in for the Supabase table and its reserve function.
// Like the real function, reserve checks and inserts without any await in
// between, so it can't be raced.
function fakeStore() {
  const rows: { id: number; ipHash: string; cost: number }[] = [];
  const store: IntakeStore = {
    async reserve(ipHash, cost, limits) {
      if (rows.filter((r) => r.ipHash === ipHash).length >= limits.perHour) {
        return { ok: false, reason: "rate_limited" };
      }
      const spent = rows.reduce((sum, r) => sum + r.cost, 0);
      if (spent + cost > limits.dailyCapUsd) return { ok: false, reason: "cap_reached" };
      rows.push({ id: rows.length + 1, ipHash, cost });
      return { ok: true, id: rows.length };
    },
    async updateCost(id, cost) {
      rows[id - 1].cost = cost;
    },
  };
  return { store, rows };
}

function deps(overrides: Partial<IntakeDeps> = {}): IntakeDeps {
  const modelResult: GeminiResult = { text: validOutput, usage: { inputTokens: 3000, outputTokens: 800 } };
  return {
    env,
    store: fakeStore().store,
    callModel: async () => modelResult,
    buildUserMessage: (text) => text,
    makeId: () => "line-1",
    log: () => {},
    ...overrides,
  };
}

describe("handleIntake", () => {
  it("returns reviewed-ready workloads and records the real cost", async () => {
    const { store, rows } = fakeStore();
    const result = await handleIntake(DESCRIPTION, "ip-a", deps({ store }));
    expect(result.ok).toBe(true);
    // 3,000 in x $0.75 + 800 out x $3.75 per 1M = $0.00225 + $0.003 = $0.00525
    expect(rows[0].cost).toBeCloseTo(0.00525, 8);
  });

  it("rejects descriptions that are too short or too long without calling the model", async () => {
    let called = false;
    const d = deps({ callModel: async () => { called = true; throw new Error("should not run"); } });
    expect(await handleIntake("hi", "ip-a", d)).toEqual({ ok: false, reason: "invalid_input" });
    expect(await handleIntake("x".repeat(2001), "ip-a", d)).toEqual({ ok: false, reason: "invalid_input" });
    expect(called).toBe(false);
  });

  it("rate-limits one visitor after the hourly limit, without affecting others", async () => {
    const { store } = fakeStore();
    const d = deps({ store });
    for (let i = 0; i < 3; i++) expect((await handleIntake(DESCRIPTION, "ip-a", d)).ok).toBe(true);
    expect(await handleIntake(DESCRIPTION, "ip-a", d)).toEqual({ ok: false, reason: "rate_limited" });
    expect((await handleIntake(DESCRIPTION, "ip-b", d)).ok).toBe(true);
  });

  it("stops calling the model once today's spend would pass the daily cap", async () => {
    const { store, rows } = fakeStore();
    rows.push({ id: 1, ipHash: "someone-else", cost: 1.999 });
    let called = false;
    const d = deps({ store, callModel: async () => { called = true; throw new Error("should not run"); } });
    expect(await handleIntake(DESCRIPTION, "ip-a", d)).toEqual({ ok: false, reason: "cap_reached" });
    expect(called).toBe(false);
  });

  it("lets a burst of parallel requests through only up to the cap", async () => {
    // Each call reserves its worst-case estimate. With a cap of 3 estimates,
    // 20 requests fired at once from different IPs must produce exactly 3 model calls.
    const estimate = estimateCostUsd("gemini-3.8-flash", DESCRIPTION);
    const { store } = fakeStore();
    let calls = 0;
    const d = deps({
      env: { ...env, LLM_DAILY_CAP_USD: estimate * 3.5 },
      store,
      callModel: async () => {
        calls++;
        return { text: validOutput, usage: { inputTokens: 3000, outputTokens: 800 } };
      },
    });
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) => handleIntake(DESCRIPTION, `ip-${i}`, d)),
    );
    expect(calls).toBe(3);
    expect(results.filter((r) => !r.ok && r.reason === "cap_reached")).toHaveLength(17);
  });

  it("falls back to the form when the model times out, keeping the cost estimate", async () => {
    const { store, rows } = fakeStore();
    const d = deps({ store, callModel: async () => { throw new GeminiError("timeout", "Gemini timed out"); } });
    expect(await handleIntake(DESCRIPTION, "ip-a", d)).toEqual({ ok: false, reason: "failed" });
    expect(rows[0].cost).toBeCloseTo(estimateCostUsd("gemini-3.8-flash", DESCRIPTION), 8);
  });

  it("falls back to the form when the model returns unusable output", async () => {
    const d = deps({ callModel: async () => ({ text: "not json", usage: { inputTokens: 1, outputTokens: 1 } }) });
    expect(await handleIntake(DESCRIPTION, "ip-a", d)).toEqual({ ok: false, reason: "failed" });
  });

  it("says so honestly when the description has no workload in it", async () => {
    const d = deps({
      callModel: async () => ({ text: JSON.stringify({ workloads: [] }), usage: { inputTokens: 1, outputTokens: 1 } }),
    });
    expect(await handleIntake("What's the weather like in Pune today?", "ip-a", d)).toEqual({
      ok: false,
      reason: "no_workloads",
    });
  });

  it("fails closed when the database is down (no limits = no AI call)", async () => {
    let called = false;
    const brokenStore: IntakeStore = {
      reserve: async () => { throw new Error("connection refused"); },
      updateCost: async () => {},
    };
    const d = deps({ store: brokenStore, callModel: async () => { called = true; throw new Error("no"); } });
    expect(await handleIntake(DESCRIPTION, "ip-a", d)).toEqual({ ok: false, reason: "failed" });
    expect(called).toBe(false);
  });
});

describe("callCostUsd", () => {
  it("uses flagship prices for a model missing from the price table, so the cap stays safe", () => {
    // $4 in / $20 out: 1M + 1M tokens = $24
    expect(callCostUsd("some-future-model", 1_000_000, 1_000_000)).toBeCloseTo(24, 6);
  });
});
