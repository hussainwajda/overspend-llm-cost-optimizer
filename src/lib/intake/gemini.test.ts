import { describe, expect, it } from "vitest";
import { buildRequestBody, callGemini, GeminiError } from "./gemini";

const options = {
  apiKey: "secret-key",
  model: "gemini-3.8-flash",
  systemPrompt: "rules",
  userMessage: "<usage_description>hi</usage_description>",
  schema: { type: "object" },
};

function fakeFetch(status: number, body: unknown) {
  const calls: { url: string; init: RequestInit }[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return { impl, calls };
}

describe("callGemini", () => {
  it("asks for JSON output with our schema and sends the key in a header, not the URL", async () => {
    const { impl, calls } = fakeFetch(200, {
      candidates: [{ content: { parts: [{ text: '{"workloads":[]}' }] } }],
      usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 20, thoughtsTokenCount: 30 },
    });
    const result = await callGemini({ ...options, fetchImpl: impl });

    expect(calls[0].url).not.toContain("secret-key");
    expect((calls[0].init.headers as Record<string, string>)["x-goog-api-key"]).toBe("secret-key");
    const body = JSON.parse(calls[0].init.body as string);
    expect(body.generationConfig.responseMimeType).toBe("application/json");
    expect(body.generationConfig.responseJsonSchema).toEqual(options.schema);
    expect(result.text).toBe('{"workloads":[]}');
    expect(result.usage).toEqual({ inputTokens: 100, outputTokens: 50 }); // thinking tokens billed as output
  });

  it("ignores thought parts and throws when no answer text comes back", async () => {
    const { impl } = fakeFetch(200, {
      candidates: [{ content: { parts: [{ text: "thinking...", thought: true }] } }],
    });
    await expect(callGemini({ ...options, fetchImpl: impl })).rejects.toMatchObject({ kind: "empty" });
  });

  it("turns an HTTP error into a GeminiError with the status", async () => {
    const { impl } = fakeFetch(429, "quota exceeded");
    const error = await callGemini({ ...options, fetchImpl: impl }).catch((e) => e);
    expect(error).toBeInstanceOf(GeminiError);
    expect(error.kind).toBe("http");
    expect(error.status).toBe(429);
  });

  it("puts the user's text in the user turn and the rules in the system instruction", () => {
    const body = buildRequestBody(options);
    expect(body.systemInstruction.parts[0].text).toBe("rules");
    expect(body.contents[0].parts[0].text).toContain("<usage_description>");
  });
});
