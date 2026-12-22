import { describe, expect, it } from "vitest";
import { makeLine } from "@/lib/test-helpers";
import { formLineFromIntake, newFormLine, parseFormLine, parseNumber, storedFormLinesSchema } from "./form";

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

describe("formLineFromIntake", () => {
  it("shows AI-read values in the form and survives a round trip back to the same line", () => {
    const line = makeLine({ label: "Support bot", requestsPerMonth: 40000, cachedPrefixShare: 0.7 });
    const form = formLineFromIntake({ line, inferred: ["quality"] });
    expect(form.requestsPerMonth).toBe("40,000");
    expect(form.cachedPrefixPercent).toBe("70");
    expect(form.provider).toBe("anthropic"); // derived from the model
    expect(form.inferred).toEqual(["quality"]);

    const back = parseFormLine(form);
    expect(back.ok && back.line).toEqual(line);
  });
});

describe("storedFormLinesSchema", () => {
  it("still loads lines saved before names and AI guesses existed", () => {
    const oldLine: Record<string, unknown> = { ...newFormLine("x") };
    delete oldLine.label;
    delete oldLine.inferred;
    const parsed = storedFormLinesSchema.safeParse([oldLine]);
    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data[0]).toMatchObject({ label: "", inferred: [] });
  });

  it("rejects saved data that doesn't match the current form shape", () => {
    expect(storedFormLinesSchema.safeParse([newFormLine("x")]).success).toBe(true);
    expect(storedFormLinesSchema.safeParse([{ id: "x", model: "old-field" }]).success).toBe(false);
    expect(storedFormLinesSchema.safeParse("not an array").success).toBe(false);
  });
});
