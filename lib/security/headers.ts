import type { NextResponse } from "next/server";

export type SecurityContext = "admin" | "embed" | "default";

const IS_DEV = process.env.NODE_ENV !== "production";

// Dev needs `'unsafe-eval'` for React Fast Refresh / Turbopack reconstructing
// callstacks across the RSC boundary, and `ws:` / `http:` so the HMR socket
// can connect. None of this is emitted in production builds.
const DEV_SCRIPT_SRC = IS_DEV ? " 'unsafe-eval'" : "";
const DEV_CONNECT_SRC = IS_DEV ? " ws: wss: http: https:" : "";

const COMMON_CSP =
  "default-src 'self'; img-src 'self' data: https:; " +
  "font-src 'self' data:; " +
  `script-src 'self' 'unsafe-inline'${DEV_SCRIPT_SRC} https://www.paypal.com https://www.sandbox.paypal.com; ` +
  "style-src 'self' 'unsafe-inline'; " +
  `connect-src 'self'${DEV_CONNECT_SRC} https://api-m.paypal.com https://api-m.sandbox.paypal.com;`;

export function applySecurityHeaders(res: NextResponse, ctx: SecurityContext): NextResponse {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set(
    "Strict-Transport-Security",
    "max-age=63072000; includeSubDomains; preload",
  );
  res.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(self)",
  );

  if (ctx === "admin") {
    res.headers.set("X-Frame-Options", "DENY");
    res.headers.set("Content-Security-Policy", `${COMMON_CSP} frame-ancestors 'none';`);
  } else if (ctx === "embed") {
    // Widget must be iframable by any WordPress host. Tenant boundary is
    // enforced by the per-tenant CORS allowlist inside API route handlers,
    // not by frame-ancestors.
    res.headers.set("Content-Security-Policy", `${COMMON_CSP} frame-ancestors *;`);
  } else {
    res.headers.set("X-Frame-Options", "SAMEORIGIN");
    res.headers.set("Content-Security-Policy", `${COMMON_CSP} frame-ancestors 'self';`);
  }
  return res;
}
