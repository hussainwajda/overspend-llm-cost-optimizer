import { describe, expect, it } from "vitest";
import { getModel } from "@/lib/pricing/models";
import { makeLine } from "@/lib/test-helpers";
import { monthlyListCost } from "./baseline";

describe("monthlyListCost", () => {
  it("multiplies tokens by list price", () => {
    // Claude Opus 5.5: $4 input, $20 output per 1M tokens.
    // 10,000 requests x 1,000 input = 10M tokens x $4  = $40
    // 10,000 requests x   500 output = 5M tokens x $20 = $100
    const model = getModel("claude-opus-5-5")!;
    expect(monthlyListCost(makeLine(), model)).toBeCloseTo(140, 6);
  });

  it("scales linearly with request volume", () => {
    const model = getModel("gpt-6.2-sol")!;
    const small = monthlyListCost(makeLine({ requestsPerMonth: 1_000 }), model);
    const big = monthlyListCost(makeLine({ requestsPerMonth: 4_000 }), model);
    expect(big).toBeCloseTo(small * 4, 6);
  });

  it("ignores caching and batch settings (those are levers, not today's cost)", () => {
    const model = getModel("claude-opus-5-5")!;
    const plain = monthlyListCost(makeLine(), model);
    const withLevers = monthlyListCost(
      makeLine({ cachedPrefixShare: 0.8, batchableShare: 1 }),
      model,
    );
    expect(withLevers).toBe(plain);
  });
});
