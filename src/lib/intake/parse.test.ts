import { describe, expect, it } from "vitest";
import { parseIntakeResponse } from "./parse";

let counter = 0;
const makeId = () => `line-${++counter}`;

const goodWorkload = {
  label: "Support bot",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 40000,
  avgInputTokens: 3000,
  avgOutputTokens: 400,
  taskType: "chat",
  quality: "good-enough",
  cachedPrefixPercent: 70,
  batchablePercent: 0,
  inferredFields: ["avgInputTokens", "avgOutputTokens", "quality"],
};

describe("parseIntakeResponse", () => {
  it("turns valid model output into workload lines, converting percents to shares", () => {
    const outcome = parseIntakeResponse(JSON.stringify({ workloads: [goodWorkload] }), makeId);
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const [first] = outcome.workloads;
    expect(first.line.label).toBe("Support bot");
    expect(first.line.cachedPrefixShare).toBe(0.7);
    expect(first.inferred).toEqual(["avgInputTokens", "avgOutputTokens", "quality"]);
  });

  it("rejects output that isn't JSON (falls back to the form)", () => {
    expect(parseIntakeResponse("Sure! Here are your workloads:", makeId)).toEqual({
      ok: false,
      reason: "invalid_json",
    });
  });

  it("rejects JSON in the wrong shape", () => {
    expect(parseIntakeResponse(JSON.stringify({ lines: [] }), makeId)).toEqual({
      ok: false,
      reason: "wrong_shape",
    });
  });

  it("skips a workload with an invented model or impossible numbers, keeps the rest", () => {
    const invented = { ...goodWorkload, modelId: "gpt-99-ultra" };
    const impossible = { ...goodWorkload, cachedPrefixPercent: 250 };
    const outcome = parseIntakeResponse(
      JSON.stringify({ workloads: [invented, goodWorkload, impossible] }),
      makeId,
    );
    expect(outcome.ok && outcome.workloads.length).toBe(1);
    expect(outcome.ok && outcome.skipped).toBe(2);
  });

  it("drops unknown names from inferredFields and rounds fractional counts", () => {
    const sloppy = {
      ...goodWorkload,
      requestsPerMonth: 1234.6,
      inferredFields: ["quality", "quality", "systemPrompt"],
    };
    const outcome = parseIntakeResponse(JSON.stringify({ workloads: [sloppy] }), makeId);
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.workloads[0].line.requestsPerMonth).toBe(1235);
    expect(outcome.workloads[0].inferred).toEqual(["quality"]);
  });
});
