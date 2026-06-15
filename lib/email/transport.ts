import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import type { EmailConfig } from "./config";

const cache = new Map<string, Transporter>();

function cacheKey(cfg: EmailConfig): string {
  // user+host+port uniquely identifies a connection pool.
  return `${cfg.user}@${cfg.host}:${cfg.port}:${cfg.secure ? "tls" : "starttls"}`;
}

/**
 * Pooled nodemailer transport. Reuses the same connection per (host, user)
 * tuple across booking requests so we are not paying TLS handshake cost
 * on every confirmation email.
 */
export function getTransport(cfg: EmailConfig): Transporter {
  const key = cacheKey(cfg);
  let transport = cache.get(key);
  if (!transport) {
    transport = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: { user: cfg.user, pass: cfg.pass },
      pool: true,
      maxConnections: 5,
      maxMessages: 100,
    });
    cache.set(key, transport);
  }
  return transport;
}
