import { z } from "zod";

// Server-only settings, read from environment variables (.env.local locally,
// Vercel project settings in production). Read on demand inside API routes,
// so a missing key only breaks the feature that needs it, not the whole build.

const intakeEnvSchema = z.object({
  INTAKE_ENABLED: z.string().default("true"),
  GEMINI_API_KEY: z.string().min(1, "GEMINI_API_KEY is missing"),
  GEMINI_MODEL: z.string().min(1, "GEMINI_MODEL is missing"),
  LLM_DAILY_CAP_USD: z.coerce.number().positive().default(2),
  INTAKE_MAX_CHARS: z.coerce.number().int().positive().default(2000),
  RATE_LIMIT_INTAKE_PER_HOUR: z.coerce.number().int().positive().default(10),
  IP_HASH_SALT: z.string().min(16, "IP_HASH_SALT must be at least 16 characters"),
});

export type IntakeEnv = z.infer<typeof intakeEnvSchema>;

// The AI helper can be switched off without a deploy: set INTAKE_ENABLED=false.
export function isIntakeEnabled(): boolean {
  return (process.env.INTAKE_ENABLED ?? "true").toLowerCase() === "true";
}

export function getIntakeEnv(): IntakeEnv {
  return intakeEnvSchema.parse(process.env);
}

const supabaseEnvSchema = z.object({
  SUPABASE_URL: z.string().url("SUPABASE_URL is missing or not a URL"),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, "SUPABASE_SERVICE_ROLE_KEY is missing"),
});

export function getSupabaseEnv() {
  return supabaseEnvSchema.parse(process.env);
}

// Saving reports and leads. Limits have defaults, so they're optional.
const shareEnvSchema = z.object({
  IP_HASH_SALT: z.string().min(16, "IP_HASH_SALT must be at least 16 characters"),
  RATE_LIMIT_REPORTS_PER_HOUR: z.coerce.number().int().positive().default(30),
  RATE_LIMIT_LEADS_PER_HOUR: z.coerce.number().int().positive().default(5),
});

export function getShareEnv() {
  return shareEnvSchema.parse(process.env);
}

// Email is optional: without these, leads are still saved and the page
// shows the report link instead of saying "check your inbox".
export function getEmailEnv(): { RESEND_API_KEY: string; EMAIL_FROM: string } | null {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  return key && from ? { RESEND_API_KEY: key, EMAIL_FROM: from } : null;
}
