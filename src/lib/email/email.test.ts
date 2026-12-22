import { describe, expect, it } from "vitest";
import { buildReport } from "@/lib/engine/optimize";
import { makeLine } from "@/lib/test-helpers";
import { sendWithResend } from "./resend";
import { priceAlertEmail, reportEmail } from "./templates";

const highReport = buildReport([
  makeLine({ modelId: "gpt-6.3-astra", requestsPerMonth: 40_000, avgInputTokens: 3_000, avgOutputTokens: 400, quality: "good-enough", cachedPrefixShare: 0.7 }),
]);
const lowReport = buildReport([makeLine({ modelId: "mistral-5-nano", quality: "cheapest" })]);
const URL = "https://overspend.test/r/Abc123_xyz-9";

describe("email templates", () => {
  it("puts the annual saving in the subject and the link in the body", () => {
    const email = reportEmail(URL, highReport, false);
    expect(email.subject).toBe("Your LLM cost report: save $19,075 a year");
    expect(email.html).toContain(URL);
    expect(email.text).toContain(URL);
    expect(email.text).not.toMatch(/Meterline/);
  });

  it("is honest when there's little to save, and mentions the call only if asked", () => {
    expect(reportEmail(URL, lowReport, false).subject).toBe("Your LLM cost report from Overspend");
    expect(reportEmail(URL, highReport, true).text).toMatch(/Meterline will email you/);
  });

  it("confirms a price-alert signup", () => {
    expect(priceAlertEmail(URL).subject).toMatch(/price alerts/);
  });
});

describe("sendWithResend", () => {
  it("sends a Bearer key and an idempotency key, and throws on an error status", async () => {
    const calls: RequestInit[] = [];
    const ok = (async (_url: string, init: RequestInit) => {
      calls.push(init);
      return new Response('{"id":"1"}', { status: 200 });
    }) as unknown as typeof fetch;
    const message = { to: "dev@example.com", subject: "s", html: "<p>h</p>", text: "t", idempotencyKey: "lead-7" };

    await sendWithResend(message, { apiKey: "re_test", from: "Overspend <hi@overspend.test>", fetchImpl: ok });
    const headers = calls[0].headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer re_test");
    expect(headers["Idempotency-Key"]).toBe("lead-7");
    expect(JSON.parse(calls[0].body as string).to).toEqual(["dev@example.com"]);

    const failing = (async () => new Response("domain not verified", { status: 403 })) as unknown as typeof fetch;
    await expect(sendWithResend(message, { apiKey: "re_test", from: "x", fetchImpl: failing })).rejects.toThrow(/403/);
  });
});
