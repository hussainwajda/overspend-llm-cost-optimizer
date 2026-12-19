import { describe, expect, it } from "vitest";
import { PROVIDERS } from "@/lib/types";
import { getModelsByProvider, MODELS } from "./models";

// These tests guard the price table against typos when prices are updated.
describe("price table", () => {
  it("has unique model ids", () => {
    const ids = MODELS.map((model) => model.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("covers all six providers with a flagship and a small model each", () => {
    for (const provider of PROVIDERS) {
      const sizes = getModelsByProvider(provider).map((model) => model.size);
      expect(sizes, provider).toContain("flagship");
      expect(sizes, provider).toContain("small");
    }
  });

  it("has positive prices, with cache reads cheaper than normal input", () => {
    for (const model of MODELS) {
      expect(model.inputPerM, model.id).toBeGreaterThan(0);
      expect(model.outputPerM, model.id).toBeGreaterThan(0);
      expect(model.cacheWritePerM, model.id).toBeGreaterThanOrEqual(model.inputPerM);
      if (model.cachedInputPerM !== null) {
        expect(model.cachedInputPerM, model.id).toBeLessThan(model.inputPerM);
      }
      expect(model.batchDiscount, model.id).toBeGreaterThanOrEqual(0);
      expect(model.batchDiscount, model.id).toBeLessThan(1);
    }
  });

  it("traces every price to an https source with a check date", () => {
    for (const model of MODELS) {
      expect(model.sourceUrl.startsWith("https://"), model.id).toBe(true);
      expect(model.checkedOn, model.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
