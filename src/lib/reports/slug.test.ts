import { describe, expect, it } from "vitest";
import { isValidSlug, newSlug } from "./slug";

describe("newSlug", () => {
  it("makes 12-character URL-safe ids that pass validation", () => {
    const slug = newSlug();
    expect(slug).toHaveLength(12);
    expect(isValidSlug(slug)).toBe(true);
    expect(encodeURIComponent(slug)).toBe(slug);
  });

  it("doesn't repeat itself (10,000 in a row are all different)", () => {
    const slugs = new Set(Array.from({ length: 10_000 }, newSlug));
    expect(slugs.size).toBe(10_000);
  });
});

describe("isValidSlug", () => {
  it("rejects anything that isn't exactly 12 safe characters", () => {
    expect(isValidSlug("short")).toBe(false);
    expect(isValidSlug("abcdefghijkl/")).toBe(false);
    expect(isValidSlug("abc def ghij")).toBe(false);
    expect(isValidSlug("../../etc/pw")).toBe(false);
  });
});
