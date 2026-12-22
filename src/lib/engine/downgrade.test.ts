import { describe, expect, it } from "vitest";
import { makeLine } from "@/lib/test-helpers";
import { findCheaperModels, recommendDowngrade } from "./downgrade";

describe("findCheaperModels", () => {
  it("only suggests frontier models when the user must stay frontier", () => {
    const options = findCheaperModels(
      makeLine({ modelId: "gpt-6.3-astra", taskType: "chat", quality: "frontier" }),
    );
    expect(options.length).toBeGreaterThan(0);
    expect(options.every((option) => option.tier === "frontier")).toBe(true);
  });

  it("never includes the current model or a model at the same price", () => {
    // Claude Fable 5.2 costs exactly the same as GPT-6.3 Astra ($8 / $40),
    // so switching saves nothing and it must not be offered.
    const ids = findCheaperModels(makeLine({ modelId: "gpt-6.3-astra" })).map(
      (option) => option.model.id,
    );
    expect(ids).not.toContain("gpt-6.3-astra");
    expect(ids).not.toContain("claude-fable-5-2");
  });

  it("returns options sorted by real cost (after caching and batch), all cheaper than today", () => {
    const options = findCheaperModels(
      makeLine({ modelId: "claude-fable-5-2", quality: "cheapest", avgInputTokens: 4_000, cachedPrefixShare: 0.6 }),
    );
    for (let i = 1; i < options.length; i++) {
      expect(options[i].optimisedCost).toBeGreaterThanOrEqual(options[i - 1].optimisedCost);
    }
    expect(options.every((option) => option.monthlySavings > 0)).toBe(true);
  });

  it("ranks a model without caching below a pricier one that can cache a long prompt", () => {
    // Qwen3.8 27B ($0.80 / $4) has no prompt caching. With a 90% repeated
    // 20,000-token prefix, Gemini 3.8 Flash ($0.75 / $3.75 + caching) is far cheaper overall.
    const options = findCheaperModels(
      makeLine({ modelId: "claude-sonnet-5-5", quality: "cheapest", avgInputTokens: 20_000, cachedPrefixShare: 0.9 }),
    );
    const ids = options.map((option) => option.model.id);
    expect(ids.indexOf("gemini-3.8-flash")).toBeLessThan(ids.indexOf("qwen/qwen3.8-27b"));
  });

  it("returns nothing for an unknown model id", () => {
    expect(findCheaperModels(makeLine({ modelId: "not-a-model" }))).toEqual([]);
  });
});

describe("recommendDowngrade", () => {
  it("picks the cheapest qualifying model for an easy task", () => {
    // Classification is an easy task, so "good enough" accepts many small models.
    // Cheapest for 10M input + 5M output tokens is Mistral 5 Nano:
    // 10 x $0.105 + 5 x $0.30 = $2.55 (vs Claude Opus 5.5 at $140).
    const pick = recommendDowngrade(
      makeLine({ modelId: "claude-opus-5-5", taskType: "classification", quality: "good-enough" }),
    );
    expect(pick?.model.id).toBe("mistral-5-nano");
    expect(pick?.monthlyCost).toBeCloseTo(2.55, 6);
    expect(pick?.monthlySavings).toBeCloseTo(137.45, 6);
  });

  it("stays with the current provider when its option is within 10% of the cheapest", () => {
    // Nightly ticket tagging on GPT-6.3 Astra: Mistral 5 Nano is cheapest ($176/mo),
    // but OpenAI's own GPT-6 Luna is $180/mo, within 10%, so we don't make them switch provider.
    const line = makeLine({
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 6_000_000,
      avgInputTokens: 500,
      avgOutputTokens: 20,
      taskType: "classification",
      quality: "good-enough",
      cachedPrefixShare: 0.3,
      batchableShare: 1,
    });
    expect(findCheaperModels(line)[0].model.id).toBe("mistral-5-nano");
    expect(recommendDowngrade(line)?.model.id).toBe("gpt-6-luna");
  });

  it("does recommend switching provider when the saving is bigger than 10%", () => {
    // Same Opus 5.5 classification example as above: Claude Haiku 5.5 ($3.50) is
    // 37% more than Mistral 5 Nano ($2.55), so switching provider is worth it.
    const pick = recommendDowngrade(
      makeLine({ modelId: "claude-opus-5-5", taskType: "classification", quality: "good-enough" }),
    );
    expect(pick?.model.id).toBe("mistral-5-nano");
  });

  it("does not downgrade agentic work to a weaker model to save money", () => {
    // Agentic is a hard task: only frontier models count as "good enough".
    // No frontier model is cheaper than Claude Sonnet 5.5 ($2 / $10).
    const pick = recommendDowngrade(
      makeLine({ modelId: "claude-sonnet-5-5", taskType: "agentic", quality: "good-enough" }),
    );
    expect(pick).toBeNull();
  });

  it("returns null when the user is already on the cheapest suitable model", () => {
    const pick = recommendDowngrade(
      makeLine({ modelId: "mistral-5-nano", taskType: "chat", quality: "cheapest" }),
    );
    expect(pick).toBeNull();
  });
});
