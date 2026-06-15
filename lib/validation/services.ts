import { z } from "zod";
import { slugSchema } from "./shared";

export const publicServicesQuerySchema = z.object({
  tenantSlug: slugSchema,
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export type PublicServicesQuery = z.infer<typeof publicServicesQuerySchema>;
