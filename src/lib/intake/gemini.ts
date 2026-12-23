// A small, dependency-free client for one Gemini call with JSON output.
// We call the REST API with fetch so every part of the request is visible here.

const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export type GeminiUsage = {
  inputTokens: number;
  outputTokens: number; // includes thinking tokens, which are billed as output
};

export type GeminiResult = {
  text: string; // the JSON string the model returned
  usage: GeminiUsage;
};

type GeminiErrorKind = "timeout" | "http" | "empty" | "network";

export class GeminiError extends Error {
  constructor(
    public kind: GeminiErrorKind,
    message: string,
    public status?: number,
  ) {
    super(message);
    this.name = "GeminiError";
  }
}

type CallOptions = {
  apiKey: string;
  model: string;
  systemPrompt: string;
  userMessage: string;
  schema: object;
  timeoutMs?: number;
  maxOutputTokens?: number;
  fetchImpl?: typeof fetch; // lets tests pass a fake fetch
};

export function buildRequestBody(options: CallOptions) {
  return {
    systemInstruction: { parts: [{ text: options.systemPrompt }] },
    contents: [{ role: "user", parts: [{ text: options.userMessage }] }],
    generationConfig: {
      // Structured output: the reply must be JSON matching our schema
      // (a standard JSON Schema, so it goes in responseJsonSchema).
      responseMimeType: "application/json",
      responseJsonSchema: options.schema,
      // Extraction doesn't need deep reasoning; "LOW" keeps it fast and cheap.
      thinkingConfig: { thinkingLevel: "LOW" },
      maxOutputTokens: options.maxOutputTokens ?? 4096,
    },
  };
}

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    thoughtsTokenCount?: number;
  };
};

export async function callGemini(options: CallOptions): Promise<GeminiResult> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const url = `${API_BASE}/${encodeURIComponent(options.model)}:generateContent`;

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": options.apiKey, // header, not URL, so the key never lands in logs
      },
      body: JSON.stringify(buildRequestBody(options)),
      signal: AbortSignal.timeout(options.timeoutMs ?? 15_000),
    });
  } catch (error) {
    const isTimeout = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    throw new GeminiError(isTimeout ? "timeout" : "network", isTimeout ? "Gemini timed out" : "Could not reach Gemini");
  }

  if (!response.ok) {
    // Log the provider's message server-side to help debugging; never send it to the browser.
    const detail = await response.text().catch(() => "");
    throw new GeminiError("http", `Gemini returned ${response.status}: ${detail.slice(0, 500)}`, response.status);
  }

  const data = (await response.json()) as GeminiResponse;
  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const text = parts
    .filter((part) => !part.thought)
    .map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!text) throw new GeminiError("empty", "Gemini returned no text");

  const usage = data.usageMetadata ?? {};
  return {
    text,
    usage: {
      inputTokens: usage.promptTokenCount ?? 0,
      outputTokens: (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0),
    },
  };
}
