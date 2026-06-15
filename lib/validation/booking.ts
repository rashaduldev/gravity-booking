import { z } from "zod";
import { emailSchema, nameSchema, phoneSchema, slugSchema } from "./shared";

const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD");

export const acceptedPolicySchema = z.object({
  policyId: z.string().min(1),
  version: z.number().int().positive(),
});

export const guestSchema = z.object({
  email: emailSchema,
  name: nameSchema,
  phone: phoneSchema.optional(),
});

export type GuestInput = z.infer<typeof guestSchema>;

/**
 * Public booking creation payload. Full-day bookings — the server expands
 * `date` into `[startsAt, endsAt)` using the tenant timezone before insert.
 */
export const createBookingSchema = z.object({
  tenantSlug: slugSchema,
  resourceId: z.string().min(1).max(64),
  date: dateOnlySchema,
  partySize: z.number().int().positive().max(100),
  guest: guestSchema,
  notes: z.string().max(2000).optional(),
  acceptedPolicies: z.array(acceptedPolicySchema).default([]),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const cancelBookingSchema = z.object({
  bookingId: z.string().min(1),
  reason: z.string().max(500).optional(),
});

export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;
