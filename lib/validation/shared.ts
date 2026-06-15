import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email().max(254);
export const nameSchema = z.string().trim().min(1).max(200);
export const phoneSchema = z
  .string()
  .trim()
  .min(5)
  .max(32)
  .regex(/^[+0-9()\-\s]+$/, "Invalid phone number");
export const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, digits and dashes");

export const isoDateTimeSchema = z.string().datetime({ offset: true });

export const currencySchema = z
  .string()
  .length(3)
  .regex(/^[A-Z]{3}$/);

export const moneyStringSchema = z
  .string()
  .regex(/^\d+\.\d{2}$/, "Money must be a string with 2 decimal places (e.g. '49.95')");
