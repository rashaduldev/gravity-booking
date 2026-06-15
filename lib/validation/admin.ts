import { z } from "zod";
import { emailSchema, slugSchema } from "./shared";

export const adminLoginSchema = z.object({
  tenantSlug: slugSchema,
  email: emailSchema,
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
