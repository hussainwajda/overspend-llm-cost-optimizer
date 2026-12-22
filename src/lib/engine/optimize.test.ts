import { describe, expect, it } from "vitest";
import { getModel } from "@/lib/pricing/models";
import { makeLine } from "@/lib/test-helpers";
import type { WorkloadLine } from "@/lib/workload";
import { monthlyListCost } from "./baseline";
import { costForRequests } from "./cost";
import { buildReport, categorise, LEVERS, optimiseLine } from "./optimize";

// A mix of realistic lines that switch on every lever somewhere.
const SAMPLE_LINES: WorkloadLine[] = [
  // support bot on a frontier model, long system prompt
  makeLine({ id: "a", modelId: "gpt-6.3-astra", requestsPerMonth: 40_000, avgInputTokens: 3_000, avgOutputTokens: 400, taskType: "chat", quality: "good-enough", cachedPrefixShare: 0.7 }),
  // nightly ticket tagging, can all wait
  makeLine({ id: "b", modelId: "gpt-6.3-astra", requestsPerMonth: 6_000_000, avgInputTokens: 600, avgOutputTokens: 30, taskType: "classification", quality: "cheapest", cachedPrefixShare: 0.5, batchableShare: 1 }),
  // frontier chat that can't be downgraded, so routing kicks in
  makeLine({ id: "c", modelId: "claude-sonnet-5-5", requestsPerMonth: 100_000, avgInputTokens: 2_500, avgOutputTokens: 500, taskType: "chat", quality: "frontier", cachedPrefixShare: 0.6, batchableShare: 0.2 }),
  // agent with a big shared context
  makeLine({ id: "d", modelId: "claude-opus-5-5", requestsPerMonth: 20_000, avgInputTokens: 8_000, avgOutputTokens: 1_500, taskType: "agentic", quality: "good-enough", cachedPrefixShare: 0.8 }),
];

describe("optimiseLine", () => {
  it("never double-counts: lever savings add up exactly to the total saving", () => {
    for (const line of SAMPLE_LINES) {
      const result = optimiseLine(line);
      const leverTotal = result.savingsByLever.reduce((sum, s) => sum + s.monthlySavings, 0);
      expect(leverTotal).toBeCloseTo(result.currentMonthlyCost - result.optimisedMonthlyCost, 6);
      for (const saving of result.savingsByLever) {
        expect(saving.monthlySavings, `${line.id} ${saving.lever}`).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("prices caching on the recommended model, not on the model being replaced", () => {
    // Line "a" moves off GPT-6.3 Astra. Caching on Astra would save a lot;
    // caching on the new, much cheaper model saves far less. Only the second is real.
    const line = SAMPLE_LINES[0];
    const result = optimiseLine(line);
    const astra = getModel("gpt-6.3-astra")!;
    const newModel = result.recommendedModel;
    expect(newModel.id).not.toBe(astra.id);
    expect(result.routedModel).toBeNull(); // keeps this example to one model

    const n = line.requestsPerMonth;
    const onNewModel =
      costForRequests(line, newModel, n, { useCache: false, useBatch: false }) -
      costForRequests(line, newModel, n, { useCache: true, useBatch: false });
    const onAstra =
      costForRequests(line, astra, n, { useCache: false, useBatch: false }) -
      costForRequests(line, astra, n, { useCache: true, useBatch: false });

    const caching = result.savingsByLever.find((s) => s.lever === "caching")!.monthlySavings;
    expect(caching).toBeCloseTo(onNewModel, 6);
    expect(caching).toBeLessThan(onAstra / 10);
  });

  it("applies levers in a fixed order: downgrade, routing, caching, batch", () => {
    const result = optimiseLine(SAMPLE_LINES[2]);
    expect(result.savingsByLever.map((s) => s.lever)).toEqual([...LEVERS]);
  });

  it("routes 30% of easy requests when no cheaper model meets the requirement", () => {
    // No frontier model is cheaper than Claude Sonnet 5.5 for chat, so the
    // line stays put and routing sends 30% of requests to a cheaper model.
    const line = SAMPLE_LINES[2];
    const result = optimiseLine(line);
    expect(result.recommendedModel.id).toBe("claude-sonnet-5-5");
    expect(result.routedModel).not.toBeNull();
    expect(result.routedShare).toBe(0.3);

    // Routing saving at list price = 30% x (Sonnet cost - routed model cost)
    const sonnet = getModel("claude-sonnet-5-5")!;
    const expected = 0.3 * (monthlyListCost(line, sonnet) - monthlyListCost(line, result.routedModel!));
    const routing = result.savingsByLever.find((s) => s.lever === "routing")!.monthlySavings;
    expect(routing).toBeCloseTo(expected, 6);
  });

  it("doesn't suggest routing for a small saving (under 10% of the line)", () => {
    // Ticket tagging stays on OpenAI's GPT-6 Luna; routing 30% to Mistral 5 Nano
    // would save under $3 a month, not worth building a router for.
    const result = optimiseLine(
      makeLine({ modelId: "gpt-6.3-astra", requestsPerMonth: 6_000_000, avgInputTokens: 500, avgOutputTokens: 20, taskType: "classification", quality: "good-enough", cachedPrefixShare: 0.3, batchableShare: 1 }),
    );
    expect(result.recommendedModel.id).toBe("gpt-6-luna");
    expect(result.routedModel).toBeNull();
  });

  it("prefers a same-provider model when two options cost the same", () => {
    // Claude Sonnet 5.5 and GPT-6.2 Sol have identical prices; moving off
    // Claude Opus 5.5 should keep the user on Anthropic.
    const result = optimiseLine(SAMPLE_LINES[3]);
    expect(result.recommendedModel.id).toBe("claude-sonnet-5-5");
  });

  it("adds Meterline's 20% on top of the optimised cost, not on today's cost", () => {
    const result = optimiseLine(SAMPLE_LINES[0]);
    expect(result.commitmentSavings).toBeCloseTo(result.optimisedMonthlyCost * 0.2, 6);
  });

  it("finds nothing to save when the setup is already efficient", () => {
    const result = optimiseLine(makeLine({ modelId: "mistral-5-nano", taskType: "chat", quality: "cheapest" }));
    expect(result.optimisedMonthlyCost).toBeCloseTo(result.currentMonthlyCost, 9);
    expect(result.savingsByLever.every((s) => s.monthlySavings === 0)).toBe(true);
    expect(result.reason).toMatch(/Nothing to change/);
  });

  it("shows at most three options, cheapest first", () => {
    const options = optimiseLine(SAMPLE_LINES[0]).options;
    expect(options.length).toBeLessThanOrEqual(3);
    for (let i = 1; i < options.length; i++) {
      expect(options[i].optimisedCost).toBeGreaterThanOrEqual(options[i - 1].optimisedCost);
    }
  });
});

describe("buildReport", () => {
  it("adds up lines and levers consistently", () => {
    const report = buildReport(SAMPLE_LINES);
    const lineTotal = report.lines.reduce((sum, r) => sum + r.currentMonthlyCost, 0);
    const leverTotal = Object.values(report.savingsByLever).reduce((a, b) => a + b, 0);

    expect(report.currentMonthly).toBeCloseTo(lineTotal, 6);
    expect(leverTotal).toBeCloseTo(report.monthlySavings, 6);
    expect(report.annualSavings).toBeCloseTo(report.monthlySavings * 12, 6);
  });
});

describe("categorise", () => {
  it("flags big savings for Meterline and small ones honestly", () => {
    expect(categorise(10_000, 1_500)).toBe("high"); // over $1,000/month
    expect(categorise(100, 40)).toBe("low"); // under $50/month
    expect(categorise(20_000, 900)).toBe("low"); // under 10% of the bill
    expect(categorise(1_000, 300)).toBe("normal");
  });
});
