import "server-only";
import { env } from "@/lib/env";
import {
  getTenantSettings,
  settingBool,
  settingNumber,
  settingString,
} from "@/lib/tenancy/settings";

export type EmailConfig = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
  replyTo?: string;
};

/** Tenant-scoped SMTP settings, falling back to app-level env defaults. */
export async function getEmailConfig(tenantId: string): Promise<EmailConfig> {
  const settings = await getTenantSettings(tenantId, [
    "smtp.host",
    "smtp.port",
    "smtp.secure",
    "smtp.user",
    "smtp.pass",
    "smtp.from",
    "smtp.reply_to",
  ]);

  const port = settingNumber(settings, "smtp.port", env.SMTP_PORT);
  const replyTo = settingString(settings, "smtp.reply_to", "");

  return {
    host: settingString(settings, "smtp.host", env.SMTP_HOST),
    port,
    secure: settingBool(settings, "smtp.secure", port === 465),
    user: settingString(settings, "smtp.user", env.SMTP_USER),
    pass: settingString(settings, "smtp.pass", env.SMTP_PASS),
    from: settingString(settings, "smtp.from", env.SMTP_FROM),
    replyTo: replyTo || undefined,
  };
}
