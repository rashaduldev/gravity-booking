import { z } from "zod";

/**
 * Two-tier env validation. In production, every secret must be set or the
 * server refuses to boot. In development and test, missing or blank values
 * are replaced with obvious placeholders so the app starts and the dev can
 * iterate before wiring up real credentials. A single warning at boot lists
 * which keys are running on placeholders so it's never silently invisible.
 */

const isProd = process.env.NODE_ENV === "production";

const DEV_PLACEHOLDERS = {
  DATABASE_URL: "postgres://postgres:postgres@localhost:5432/gravity_lines",
  APP_URL: "http://localhost:3000",
  SESSION_COOKIE_SECRET: "dev-only-session-secret-change-me-please-32+chars",
  PAYPAL_CLIENT_ID: "dev-paypal-client-id",
  PAYPAL_CLIENT_SECRET: "dev-paypal-client-secret",
  SMTP_HOST: "localhost",
  SMTP_PORT: "1025",
  SMTP_USER: "dev",
  SMTP_PASS: "dev",
  SMTP_FROM: "dev@localhost",
} as const;

/** Empty / whitespace strings count as "not set" so blanks in .env get defaulted. */
const trimmedOptional = z.preprocess((v) => {
  if (typeof v !== "string") return v;
  const t = v.trim();
  return t.length === 0 ? undefined : t;
}, z.string().optional());

const trimmedOptionalUrl = z.preprocess((v) => {
  if (typeof v !== "string") return v;
  const t = v.trim();
  return t.length === 0 ? undefined : t;
}, z.string().url().optional());

const rawSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),

  DATABASE_URL: trimmedOptionalUrl,
  APP_URL: trimmedOptionalUrl,

  SESSION_COOKIE_NAME: trimmedOptional,
  SESSION_COOKIE_SECRET: trimmedOptional,
  SESSION_TTL_HOURS: z.coerce.number().int().positive().default(24 * 7),

  PAYPAL_CLIENT_ID: trimmedOptional,
  PAYPAL_CLIENT_SECRET: trimmedOptional,
  PAYPAL_ENV: z.enum(["sandbox", "live"]).default("sandbox"),
  PAYPAL_WEBHOOK_ID: trimmedOptional,

  SMTP_HOST: trimmedOptional,
  // Empty / blank string must become `undefined` BEFORE coercion — otherwise
  // Number("") === 0 and `.positive()` throws "Too small". Blank → default.
  SMTP_PORT: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z.coerce.number().int().positive().optional(),
  ),
  SMTP_USER: trimmedOptional,
  SMTP_PASS: trimmedOptional,
  SMTP_FROM: trimmedOptional,

  UPSTASH_REDIS_REST_URL: trimmedOptionalUrl,
  UPSTASH_REDIS_REST_TOKEN: trimmedOptional,

  MARKETING_TENANT_SLUG: trimmedOptional,
});

export type Env = {
  NODE_ENV: "development" | "production" | "test";
  DATABASE_URL: string;
  APP_URL: string;
  SESSION_COOKIE_NAME: string;
  SESSION_COOKIE_SECRET: string;
  SESSION_TTL_HOURS: number;
  PAYPAL_CLIENT_ID: string;
  PAYPAL_CLIENT_SECRET: string;
  PAYPAL_ENV: "sandbox" | "live";
  PAYPAL_WEBHOOK_ID: string | undefined;
  SMTP_HOST: string;
  SMTP_PORT: number;
  SMTP_USER: string;
  SMTP_PASS: string;
  SMTP_FROM: string;
  UPSTASH_REDIS_REST_URL: string | undefined;
  UPSTASH_REDIS_REST_TOKEN: string | undefined;
  MARKETING_TENANT_SLUG: string | undefined;
};

function parseEnv(): Env {
  if (process.env.SKIP_ENV_VALIDATION === "1") {
    return process.env as unknown as Env;
  }

  const parsed = rawSchema.safeParse(process.env);
  if (!parsed.success) {
    // Shape errors (bad URL, bad enum) — these are never safe to default.
    const formatted = parsed.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment variables:\n${formatted}`);
  }

  const raw = parsed.data;
  const missing: string[] = [];

  const resolved: Env = {
    NODE_ENV: raw.NODE_ENV,
    DATABASE_URL: pick(raw.DATABASE_URL, "DATABASE_URL", DEV_PLACEHOLDERS.DATABASE_URL, missing),
    APP_URL: pick(raw.APP_URL, "APP_URL", DEV_PLACEHOLDERS.APP_URL, missing),
    SESSION_COOKIE_NAME: raw.SESSION_COOKIE_NAME ?? "gl_session",
    SESSION_COOKIE_SECRET: pickSecret(
      raw.SESSION_COOKIE_SECRET,
      "SESSION_COOKIE_SECRET",
      DEV_PLACEHOLDERS.SESSION_COOKIE_SECRET,
      missing,
    ),
    SESSION_TTL_HOURS: raw.SESSION_TTL_HOURS,
    PAYPAL_CLIENT_ID: pick(
      raw.PAYPAL_CLIENT_ID,
      "PAYPAL_CLIENT_ID",
      DEV_PLACEHOLDERS.PAYPAL_CLIENT_ID,
      missing,
    ),
    PAYPAL_CLIENT_SECRET: pick(
      raw.PAYPAL_CLIENT_SECRET,
      "PAYPAL_CLIENT_SECRET",
      DEV_PLACEHOLDERS.PAYPAL_CLIENT_SECRET,
      missing,
    ),
    PAYPAL_ENV: raw.PAYPAL_ENV,
    PAYPAL_WEBHOOK_ID: raw.PAYPAL_WEBHOOK_ID,
    SMTP_HOST: pick(raw.SMTP_HOST, "SMTP_HOST", DEV_PLACEHOLDERS.SMTP_HOST, missing),
    SMTP_PORT: raw.SMTP_PORT ?? Number(DEV_PLACEHOLDERS.SMTP_PORT),
    SMTP_USER: pick(raw.SMTP_USER, "SMTP_USER", DEV_PLACEHOLDERS.SMTP_USER, missing),
    SMTP_PASS: pick(raw.SMTP_PASS, "SMTP_PASS", DEV_PLACEHOLDERS.SMTP_PASS, missing),
    SMTP_FROM: pick(raw.SMTP_FROM, "SMTP_FROM", DEV_PLACEHOLDERS.SMTP_FROM, missing),
    UPSTASH_REDIS_REST_URL: raw.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: raw.UPSTASH_REDIS_REST_TOKEN,
    MARKETING_TENANT_SLUG: raw.MARKETING_TENANT_SLUG,
  };

  if (missing.length > 0) {
    if (isProd) {
      throw new Error(
        `Missing required production environment variables:\n${missing
          .map((k) => `  - ${k}`)
          .join("\n")}`,
      );
    }
    console.warn(
      `[env] Using development placeholders for: ${missing.join(", ")}.\n` +
        `[env] Update your .env file before going to production.`,
    );
  }

  return resolved;
}

function pick(
  value: string | undefined,
  key: string,
  placeholder: string,
  missing: string[],
): string {
  if (value && value.length > 0) return value;
  missing.push(key);
  return placeholder;
}

/** SESSION_COOKIE_SECRET also has a length floor — enforce it after defaulting. */
function pickSecret(
  value: string | undefined,
  key: string,
  placeholder: string,
  missing: string[],
): string {
  if (value && value.length >= 32) return value;
  if (value && value.length > 0 && !isProd) {
    // Too-short but present: still warn so it gets fixed; pad to meet length.
    missing.push(`${key} (must be ≥32 chars)`);
    return (value + placeholder).slice(0, Math.max(32, placeholder.length));
  }
  missing.push(key);
  return placeholder;
}

export const env = parseEnv();
