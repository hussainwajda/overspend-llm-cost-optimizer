import { describe, expect, it } from "vitest";
import { getModel } from "@/lib/pricing/models";
import { makeLine } from "@/lib/test-helpers";
import { canCache, costForRequests } from "./cost";

// Shared example: 1,000 requests, 4,000 input tokens (half of it a repeated
// prefix = 2,000 tokens, above the 1,024 minimum) and 100 output tokens each.
const line = makeLine({
  requestsPerMonth: 1_000,
  avgInputTokens: 4_000,
  avgOutputTokens: 100,
  cachedPrefixShare: 0.5,
});

const off = { useCache: false, useBatch: false };
const cacheOnly = { useCache: true, useBatch: false };
const both = { useCache: true, useBatch: true };

describe("prompt caching", () => {
  it("reads 90% of the prefix from cache and writes 10% at the write price", () => {
    // Claude Sonnet 5.5: input $2, output $10, cache read $0.10, cache write $2.50
    // fresh input  2.0M x $2.00 = $4.00
    // cache reads  1.8M x $0.10 = $0.18
    // cache writes 0.2M x $2.50 = $0.50
    // output       0.1M x $10   = $1.00   -> total $5.68 (vs $9.00 without caching)
    const sonnet = getModel("claude-sonnet-5-5")!;
    expect(costForRequests(line, sonnet, 1_000, off)).toBeCloseTo(9, 6);
    expect(costForRequests(line, sonnet, 1_000, cacheOnly)).toBeCloseTo(5.68, 6);
  });

  it("skips caching when the prefix is shorter than 1,024 tokens", () => {
    const shortPrefix = makeLine({ avgInputTokens: 1_000, cachedPrefixShare: 0.5 }); // 500 tokens
    const sonnet = getModel("claude-sonnet-5-5")!;
    expect(canCache(shortPrefix, sonnet)).toBe(false);
    expect(costForRequests(shortPrefix, sonnet, 10_000, cacheOnly)).toBe(
      costForRequests(shortPrefix, sonnet, 10_000, off),
    );
  });

  it("skips caching on a model that has no prompt caching", () => {
    const qwen = getModel("qwen/qwen3.8-27b")!;
    expect(canCache(line, qwen)).toBe(false);
    expect(costForRequests(line, qwen, 1_000, cacheOnly)).toBe(costForRequests(line, qwen, 1_000, off));
  });
});

describe("batch pricing", () => {
  it("discounts the batchable share, stacking with caching where allowed", () => {
    // Anthropic stacks batch with caching: $5.68 x (50% batchable x 50% off) = $1.42 off -> $4.26
    const sonnet = getModel("claude-sonnet-5-5")!;
    const half = { ...line, batchableShare: 0.5 };
    expect(costForRequests(half, sonnet, 1_000, both)).toBeCloseTo(4.26, 6);
  });

  it("does not discount cached reads where the provider doesn't stack", () => {
    // Gemini 3.8 Flash: input $0.75, output $3.75, cache read $0.075, write $0.75
    // fresh 2.0M x 0.75 = 1.50, reads 1.8M x 0.075 = 0.135,
    // writes 0.2M x 0.75 = 0.15, output 0.1M x 3.75 = 0.375 -> total $2.16
    // discountable = 2.16 - 0.135 (cached reads) = 2.025
    // saving = 2.025 x 50% batchable x 50% off = 0.50625 -> $1.65375
    const flash = getModel("gemini-3.8-flash")!;
    const half = { ...line, batchableShare: 0.5 };
    expect(costForRequests(half, flash, 1_000, both)).toBeCloseTo(1.65375, 6);
  });

  it("gives no batch saving on a provider without a batch API", () => {
    const deepseek = getModel("deepseek-flash")!;
    const all = { ...line, batchableShare: 1 };
    expect(costForRequests(all, deepseek, 1_000, both)).toBe(
      costForRequests(all, deepseek, 1_000, cacheOnly),
    );
  });
});

describe("long-prompt pricing", () => {
  it("charges Claude Haiku 5.5 five times more above 100,000 input tokens", () => {
    const haiku = getModel("claude-haiku-5-5")!;
    const short = makeLine({ avgInputTokens: 100_000, avgOutputTokens: 1_000 });
    const long = makeLine({ avgInputTokens: 100_001, avgOutputTokens: 1_000 });
    const perTokenShort = costForRequests(short, haiku, 1, off) / 101_000;
    const perTokenLong = costForRequests(long, haiku, 1, off) / 101_001;
    expect(perTokenLong / perTokenShort).toBeCloseTo(5, 3);
  });
});
