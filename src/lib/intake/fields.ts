// Fields the AI helper may say it guessed. The form marks these "AI guess".
// Kept in its own file so browser code can use it without pulling in the
// (server-side) prompt text.
export const INFERABLE_FIELDS = [
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "quality",
  "cachedPrefixPercent",
  "batchablePercent",
] as const;
export type InferableField = (typeof INFERABLE_FIELDS)[number];
