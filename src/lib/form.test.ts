import { describe, expect, it } from "vitest";
import { newFormLine, parseFormLine, parseNumber, storedFormLinesSchema } from "./form";

describe("parseNumber", () => {
  it("accepts thousands separators and spaces", () => {
    expect(parseNumber("40,000")).toBe(40000);
    expect(parseNumber(" 1 200 ")).toBe(1200);
  });

  it("treats empty or non-numeric text as invalid", () => {
    expect(parseNumber("")).toBeNaN();
    expect(parseNumber("lots")).toBeNaN();
  });
});

describe("parseFormLine", () => {
  it("turns the default form line into a valid workload line", () => {
    const result = parseFormLine(newFormLine("x"));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.line.requestsPerMonth).toBe(50000);
      expect(result.line.cachedPrefixShare).toBe(0.5); // 50% -> 0.5
    }
  });

  it("returns a friendly error on the field the user typed into", () => {
    const form = { ...newFormLine("x"), requestsPerMonth: "", cachedPrefixPercent: "150" };
    const result = parseFormLine(form);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.requestsPerMonth).toMatch(/whole number/);
      expect(result.errors.cachedPrefixPercent).toMatch(/0 to 100/); // not "cachedPrefixShare"
      expect(result.errors.avgInputTokens).toBeUndefined();
    }
  });
});

describe("storedFormLinesSchema", () => {
  it("rejects saved data that doesn't match the current form shape", () => {
    expect(storedFormLinesSchema.safeParse([newFormLine("x")]).success).toBe(true);
    expect(storedFormLinesSchema.safeParse([{ id: "x", model: "old-field" }]).success).toBe(false);
    expect(storedFormLinesSchema.safeParse("not an array").success).toBe(false);
  });
});
