import { describe, expect, it } from "vitest";
import { MODELS } from "@/lib/pricing/models";
import { getTier, meetsRequirement, minimumTier, MODEL_TIERS } from "./tiers";

describe("getTier", () => {
  it("keeps a frontier model frontier on hard tasks", () => {
    expect(getTier("claude-sonnet-5-5", "code")).toBe("frontier");
  });

  it("moves a strong model down on hard tasks and up on easy tasks", () => {
    expect(getTier("claude-haiku-5-5", "chat")).toBe("strong");
    expect(getTier("claude-haiku-5-5", "agentic")).toBe("basic");
    expect(getTier("claude-haiku-5-5", "classification")).toBe("frontier");
  });

  it("marks basic models unsuitable for agentic work", () => {
    expect(getTier("gpt-6-luna", "agentic")).toBe("unsuitable");
  });

  it("treats an unknown model as unsuitable", () => {
    expect(getTier("made-up-model", "chat")).toBe("unsuitable");
  });
});

describe("requirements", () => {
  it("maps each quality requirement to a minimum tier", () => {
    expect(minimumTier("frontier")).toBe("frontier");
    expect(minimumTier("good-enough")).toBe("strong");
    expect(minimumTier("cheapest")).toBe("basic");
  });

  it("never lets an unsuitable model meet even the cheapest requirement", () => {
    expect(meetsRequirement("gpt-6-luna", "agentic", "cheapest")).toBe(false);
  });
});

describe("tier data", () => {
  it("has a tier and a source for every priced model", () => {
    for (const model of MODELS) {
      const entry = MODEL_TIERS[model.id];
      expect(entry, `missing tier for ${model.id}`).toBeDefined();
      expect(entry.sourceUrl.startsWith("https://")).toBe(true);
    }
  });
});
