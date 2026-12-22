import { z } from "zod";
import { SLUG_PATTERN } from "@/lib/reports/slug";

// The lead form, shared by the browser (to build the request) and the server
// (to check it). Everything except the email is optional.

export const ROLES = [
  "Engineer",
  "Engineering lead / CTO",
  "Founder / CEO",
  "Product",
  "Other",
] as const;

// Monthly LLM API spend, in US dollars.
export const SPEND_BANDS = ["Under $1k", "$1k to $10k", "$10k to $50k", "Over $50k"] as const;

// "report": email me this report. "price_alert": tell me when prices drop.
export const LEAD_KINDS = ["report", "price_alert"] as const;
export type LeadKind = (typeof LEAD_KINDS)[number];

// An empty text box arrives as "", which we store as "not given".
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => (value ? value : undefined));

export const leadSchema = z.object({
  slug: z.string().regex(SLUG_PATTERN),
  kind: z.enum(LEAD_KINDS),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  company: optionalText(100),
  role: z.enum(ROLES).optional(),
  spendBand: z.enum(SPEND_BANDS).optional(),
  wantsCall: z.boolean().default(false),
  // Honeypot: a field hidden from people. Bots fill in every box they find.
  website: z.string().max(500).optional(),
});

export type LeadInput = z.infer<typeof leadSchema>;
