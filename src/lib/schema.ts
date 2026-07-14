import { z } from "zod";

const phoneRegex = /^[0-9+()\-\s]{6,20}$/;

export const leadSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(phoneRegex, "invalid_phone"),
  lineId: z.string().trim().max(80).optional().or(z.literal("")),
  email: z
    .string()
    .trim()
    .email("invalid_email")
    .max(160)
    .optional()
    .or(z.literal("")),
  preferredLanguage: z.enum(["th", "en", "zh"]).default("th"),
  company: z.string().trim().max(160).optional().or(z.literal("")),
  serviceInterest: z.enum([
    "web_app",
    "ai_solutions",
    "digital_marketing",
    "other",
  ]),
  projectBudget: z.coerce.number().nonnegative().optional(),
  timeline: z.string().trim().max(120).optional().or(z.literal("")),
  message: z.string().trim().max(2000).optional().or(z.literal("")),
  // UTM / attribution
  source: z.string().max(120).optional().or(z.literal("")),
  medium: z.string().max(120).optional().or(z.literal("")),
  campaign: z.string().max(120).optional().or(z.literal("")),
  // Cloudflare Turnstile token (verified server-side when configured)
  turnstileToken: z.string().max(4000).optional().or(z.literal("")),
  // Honeypot — must stay empty
  website: z.string().max(0).optional().or(z.literal("")),
  consent: z
    .union([z.boolean(), z.literal("true"), z.literal("on")])
    .refine((v) => v === true || v === "true" || v === "on", {
      message: "consent_required",
    }),
});

export type LeadInput = z.infer<typeof leadSchema>;
