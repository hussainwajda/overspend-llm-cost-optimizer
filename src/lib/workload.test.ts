import { describe, expect, it } from "vitest";
import { makeLine } from "@/lib/test-helpers";
import { workloadLineSchema } from "./workload";

describe("workloadLineSchema", () => {
  it("accepts a valid line", () => {
    expect(workloadLineSchema.safeParse(makeLine()).success).toBe(true);
  });

  it("rejects a model that isn't in the price table", () => {
    const result = workloadLineSchema.safeParse(makeLine({ modelId: "gpt-99" }));
    expect(result.success).toBe(false);
  });

  it("rejects shares outside 0 to 1 and non-whole token counts", () => {
    expect(workloadLineSchema.safeParse(makeLine({ cachedPrefixShare: 1.5 })).success).toBe(false);
    expect(workloadLineSchema.safeParse(makeLine({ batchableShare: -0.1 })).success).toBe(false);
    expect(workloadLineSchema.safeParse(makeLine({ avgInputTokens: 10.5 })).success).toBe(false);
  });
});
