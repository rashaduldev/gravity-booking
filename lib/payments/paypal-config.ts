import "server-only";
import { env } from "@/lib/env";
import { getTenantSettings, settingString } from "@/lib/tenancy/settings";

export type PayPalEnv = "sandbox" | "live";

export type PayPalConfig = {
  clientId: string;
  clientSecret: string;
  env: PayPalEnv;
  baseUrl: string;
  /** PayPal-issued webhook id used to verify inbound notification signatures. */
  webhookId: string | null;
};

const BASE_URLS: Record<PayPalEnv, string> = {
  sandbox: "https://api-m.sandbox.paypal.com",
  live: "https://api-m.paypal.com",
};

function normaliseEnv(raw: string): PayPalEnv {
  return raw === "live" ? "live" : "sandbox";
}

/** Tenant PayPal credentials, falling back to app-level env defaults. */
export async function getPayPalConfig(tenantId: string): Promise<PayPalConfig> {
  const settings = await getTenantSettings(tenantId, [
    "paypal.client_id",
    "paypal.client_secret",
    "paypal.env",
    "paypal.webhook_id",
  ]);

  const envName = normaliseEnv(settingString(settings, "paypal.env", env.PAYPAL_ENV));
  const webhookId = settingString(settings, "paypal.webhook_id", env.PAYPAL_WEBHOOK_ID ?? "");

  return {
    clientId: settingString(settings, "paypal.client_id", env.PAYPAL_CLIENT_ID),
    clientSecret: settingString(settings, "paypal.client_secret", env.PAYPAL_CLIENT_SECRET),
    env: envName,
    baseUrl: BASE_URLS[envName],
    webhookId: webhookId.length > 0 ? webhookId : null,
  };
}
