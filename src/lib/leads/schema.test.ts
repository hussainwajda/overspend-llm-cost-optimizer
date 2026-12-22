import { describe, expect, it } from "vitest";
import { leadSchema } from "./schema";

const base = { slug: "Abc123_xyz-9", kind: "report", email: "dev@example.com" };

describe("leadSchema", () => {
  it("needs only an email; empty optional boxes count as not given", () => {
    const parsed = leadSchema.parse({ ...base, company: "  ", role: undefined });
    expect(parsed.company).toBeUndefined();
    expect(parsed.wantsCall).toBe(false);
  });

  it("tidies the email (trims and lowercases it)", () => {
    expect(leadSchema.parse({ ...base, email: "  Dev@Example.COM " }).email).toBe("dev@example.com");
  });

  it("only accepts the roles and spend bands from the form", () => {
    expect(leadSchema.safeParse({ ...base, role: "Hacker" }).success).toBe(false);
    expect(leadSchema.safeParse({ ...base, spendBand: "$1k to $10k" }).success).toBe(true);
  });
});
