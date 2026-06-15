import { z } from "zod";

const trimmedString = (max: number) =>
  z
    .string()
    .trim()
    .min(1, "Required")
    .max(max);

const optionalUrl = z
  .string()
  .trim()
  .max(2048)
  .url("Must be a valid URL")
  .or(z.literal(""))
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional();

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .or(z.literal(""))
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional();

export const testimonialInputSchema = z.object({
  authorName: trimmedString(120),
  authorRole: optionalText(160),
  quote: trimmedString(2000),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  avatarUrl: optionalUrl,
  isPublished: z.coerce.boolean().default(true),
  sortIndex: z.coerce.number().int().min(0).max(9999).default(0),
});
export type TestimonialInput = z.infer<typeof testimonialInputSchema>;

export const teamMemberInputSchema = z.object({
  name: trimmedString(120),
  role: trimmedString(160),
  bio: optionalText(2000),
  photoUrl: optionalUrl,
  isPublished: z.coerce.boolean().default(true),
  sortIndex: z.coerce.number().int().min(0).max(9999).default(0),
});
export type TeamMemberInput = z.infer<typeof teamMemberInputSchema>;

const FAQ_TAGS = ["general", "services", "contact", "billing"] as const;
export const faqTagSchema = z.enum(FAQ_TAGS);
export type FaqTag = z.infer<typeof faqTagSchema>;
export const FAQ_TAG_VALUES = FAQ_TAGS;

export const faqItemInputSchema = z.object({
  question: trimmedString(280),
  answer: trimmedString(4000),
  tag: faqTagSchema.default("general"),
  isPublished: z.coerce.boolean().default(true),
  sortIndex: z.coerce.number().int().min(0).max(9999).default(0),
});
export type FaqItemInput = z.infer<typeof faqItemInputSchema>;
