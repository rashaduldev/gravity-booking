import { NextRequest, NextResponse } from "next/server";
import {
  processPayPalWebhook,
  type WebhookOutcome,
} from "@/lib/payments/paypal-webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * PayPal webhook receiver. The handler is intentionally thin — all the
 * verification / capture / state-machine logic lives in
 * `lib/payments/paypal-webhook.ts` so it can be unit-tested without HTTP.
 *
 * Status code policy:
 *   - 200 on processed, duplicate, or ignored event types. PayPal stops
 *     retrying on any 2xx, and we want it to stop in all three cases.
 *   - 400 on malformed JSON or unparseable event envelope.
 *   - 401 on signature failure / missing webhook configuration — PayPal
 *     will retry, which is what we want until the tenant config is fixed.
 *   - 404 on orders we have no record of (likely from another integration).
 *   - 500 on unexpected processor failure — PayPal retries with backoff.
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonResponse(400, { ok: false, error: "invalid_json" });
  }

  const headers = {
    authAlgo: req.headers.get("paypal-auth-algo"),
    certUrl: req.headers.get("paypal-cert-url"),
    transmissionId: req.headers.get("paypal-transmission-id"),
    transmissionSig: req.headers.get("paypal-transmission-sig"),
    transmissionTime: req.headers.get("paypal-transmission-time"),
  };

  let outcome: WebhookOutcome;
  try {
    outcome = await processPayPalWebhook(headers, body);
  } catch (err) {
    console.error("[paypal-webhook] unhandled error", {
      error: err instanceof Error ? err.message : err,
    });
    return jsonResponse(500, { ok: false, error: "internal" });
  }

  return outcomeToResponse(outcome);
}

function outcomeToResponse(outcome: WebhookOutcome): NextResponse {
  switch (outcome.kind) {
    case "ok":
      return jsonResponse(200, { ok: true, status: outcome.reason });
    case "invalid":
      return jsonResponse(400, { ok: false, error: outcome.reason });
    case "not_found":
      return jsonResponse(404, { ok: false, error: outcome.reason });
    case "unauthorized":
      return jsonResponse(401, { ok: false, error: outcome.reason });
    case "error":
      return jsonResponse(500, { ok: false, error: outcome.reason });
  }
}

function jsonResponse(status: number, body: Record<string, unknown>): NextResponse {
  return NextResponse.json(body, { status });
}
