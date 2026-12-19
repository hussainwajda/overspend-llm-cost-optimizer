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

  it("returns options sorted cheapest first, all cheaper than today", () => {
    const options = findCheaperModels(makeLine({ modelId: "claude-fable-5-2", quality: "cheapest" }));
    for (let i = 1; i < options.length; i++) {
      expect(options[i].monthlyCost).toBeGreaterThanOrEqual(options[i - 1].monthlyCost);
    }
    expect(options.every((option) => option.monthlySavings > 0)).toBe(true);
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
