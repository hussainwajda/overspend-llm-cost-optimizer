import { describe, expect, it } from "vitest";
import { readJsonBody } from "./body";

const post = (body: string, headers: Record<string, string> = {}) =>
  new Request("http://localhost/api/x", { method: "POST", body, headers });

describe("readJsonBody", () => {
  it("parses a normal JSON body", async () => {
    expect(await readJsonBody(post('{"a":1}'), 100)).toEqual({ a: 1 });
  });

  it("refuses a body over the limit, even if content-length lies", async () => {
    const big = JSON.stringify({ text: "x".repeat(500) });
    expect(await readJsonBody(post(big), 100)).toBeNull();
    expect(await readJsonBody(post(big, { "content-length": "10" }), 100)).toBeNull();
  });

  it("returns null for text that isn't JSON", async () => {
    expect(await readJsonBody(post("hello"), 100)).toBeNull();
  });
});
