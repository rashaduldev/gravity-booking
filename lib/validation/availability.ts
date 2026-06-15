import { z } from "zod";
import { slugSchema } from "./shared";

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD");

export const publicAvailabilityQuerySchema = z
  .object({
    tenantSlug: slugSchema,
    from: dateOnly,
    to: dateOnly,
    resourceId: z.string().min(1).max(64).optional(),
  })
  .refine((v) => v.from <= v.to, {
    message: "`from` must be on or before `to`",
    path: ["to"],
  });

export type PublicAvailabilityQuery = z.infer<typeof publicAvailabilityQuerySchema>;
