import type { IntakeFailure } from "./handle";

// What the user sees when the AI helper can't help. Every message points
// back to the manual form, which always works.
export const INTAKE_FAILURE_MESSAGES: Record<IntakeFailure, string> = {
  disabled: "The AI helper is switched off right now. Fill in the form below instead; it takes about a minute.",
  invalid_input: "Describe your usage in 10 to 2,000 characters, or fill in the form below.",
  rate_limited: "You've used the AI helper a lot in the last hour. Fill in the form below, or try again later.",
  cap_reached: "The AI helper has used up today's budget. Fill in the form below instead; the results are the same.",
  no_workloads:
    "We couldn't find an LLM workload in that. Try naming the model and roughly how many requests you make, or fill in the form below.",
  failed: "The AI helper couldn't read that just now. Fill in the form below instead.",
};
