import { NextRequest, NextResponse } from "next/server";
import { rateLimit, type Bucket } from "@/lib/rate-limit";
import { applySecurityHeaders, type SecurityContext } from "@/lib/security/headers";
import {
  hasLocalePrefix,
  parseAcceptLanguage,
  pickLocaleFromCookie,
} from "@/lib/i18n/detect";
import { LOCALE_COOKIE } from "@/lib/i18n/config";

const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME ?? "gl_session";

function clientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return req.headers.get("x-real-ip") ?? "0.0.0.0";
}

function pickBucket(pathname: string): Bucket {
  if (pathname.startsWith("/api/admin/auth")) return "admin-auth";
  if (pathname.startsWith("/api/admin")) return "admin-api";
  if (pathname.startsWith("/api/public") || pathname.startsWith("/embed")) {
    return "embed-public";
  }
  return "default";
}

function pickContext(pathname: string): SecurityContext {
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) return "admin";
  if (pathname.startsWith("/embed") || pathname.startsWith("/api/public")) return "embed";
  return "default";
}

function applyEmbedCors(req: NextRequest, res: NextResponse): NextResponse {
  const origin = req.headers.get("origin") ?? "*";
  res.headers.set("Access-Control-Allow-Origin", origin);
  res.headers.set("Vary", "Origin");
  res.headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.headers.set("Access-Control-Allow-Headers", "Content-Type, X-Tenant-Slug");
  res.headers.set("Access-Control-Max-Age", "86400");
  return res;
}

function isInfraPath(pathname: string): boolean {
  return (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/embed") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    /\.[A-Za-z0-9]+$/.test(pathname)
  );
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const ip = clientIp(req);
  const isAdminUi = pathname.startsWith("/admin");
  const isAdminApi = pathname.startsWith("/api/admin");
  const isEmbed = pathname.startsWith("/embed") || pathname.startsWith("/api/public");

  // ── Locale redirect for marketing routes ─────────────────────────────
  // Anything that isn't infra and isn't already locale-prefixed gets
  // redirected to /<locale><pathname>. The locale is picked from cookie,
  // then Accept-Language, falling back to DEFAULT_LOCALE.
  if (!isInfraPath(pathname) && !hasLocalePrefix(pathname)) {
    const cookieLocale = pickLocaleFromCookie(req.cookies.get(LOCALE_COOKIE)?.value);
    const locale =
      cookieLocale ?? parseAcceptLanguage(req.headers.get("accept-language"));
    const url = req.nextUrl.clone();
    url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }

  if (req.method === "OPTIONS" && isEmbed) {
    return applyEmbedCors(req, new NextResponse(null, { status: 204 }));
  }

  const bucket = pickBucket(pathname);
  const rl = await rateLimit(ip, bucket);
  if (!rl.ok) {
    const res = NextResponse.json({ error: "Too Many Requests" }, { status: 429 });
    res.headers.set("Retry-After", Math.ceil((rl.resetAt - Date.now()) / 1000).toString());
    res.headers.set("X-RateLimit-Limit", rl.limit.toString());
    res.headers.set("X-RateLimit-Remaining", "0");
    return res;
  }

  if (isAdminUi && pathname !== "/admin/login") {
    if (!req.cookies.get(SESSION_COOKIE)) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
  }

  if (isAdminApi && !pathname.startsWith("/api/admin/auth")) {
    if (!req.cookies.get(SESSION_COOKIE)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  let res = NextResponse.next();
  res.headers.set("X-RateLimit-Limit", rl.limit.toString());
  res.headers.set("X-RateLimit-Remaining", rl.remaining.toString());
  if (isEmbed) res = applyEmbedCors(req, res);
  return applySecurityHeaders(res, pickContext(pathname));
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/embed/:path*",
    "/api/:path*",
    // Marketing pages: everything that is not infra. The `isInfraPath`
    // guard above is the source of truth; this matcher is just a
    // performance filter so the function doesn't fire on `_next/*`.
    "/((?!_next|favicon\\.ico|robots\\.txt|sitemap\\.xml).*)",
  ],
};
