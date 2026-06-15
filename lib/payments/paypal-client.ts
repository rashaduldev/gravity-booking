import "server-only";
import { BookingError } from "@/lib/booking/errors";
import type { PayPalConfig } from "./paypal-config";

type TokenCacheEntry = { token: string; expiresAt: number };
const tokenCache = new Map<string, TokenCacheEntry>();

async function getAccessToken(cfg: PayPalConfig): Promise<string> {
  const cacheKey = `${cfg.env}:${cfg.clientId}`;
  const cached = tokenCache.get(cacheKey);
  // Refresh 60s before nominal expiry to avoid mid-flight 401s.
  if (cached && cached.expiresAt - 60_000 > Date.now()) {
    return cached.token;
  }

  const auth = Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString("base64");
  const res = await fetch(`${cfg.baseUrl}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });

  if (!res.ok) {
    throw BookingError.paymentProvider(
      `PayPal token endpoint returned ${res.status}`,
    );
  }
  const body = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!body.access_token || typeof body.expires_in !== "number") {
    throw BookingError.paymentProvider("PayPal token response malformed");
  }
  const entry: TokenCacheEntry = {
    token: body.access_token,
    expiresAt: Date.now() + body.expires_in * 1000,
  };
  tokenCache.set(cacheKey, entry);
  return entry.token;
}

export type CreateOrderInput = {
  cfg: PayPalConfig;
  amount: string; // "49.95"
  currency: string; // "USD"
  bookingReference: string;
  returnUrl: string;
  cancelUrl: string;
};

export type CreatedOrder = {
  orderId: string;
  approvalUrl: string;
  rawResponse: Record<string, unknown>;
};

type PayPalOrderResponse = {
  id?: string;
  status?: string;
  links?: { rel: string; href: string }[];
  purchase_units?: Array<{
    payments?: {
      captures?: Array<{ id?: string; status?: string }>;
    };
  }>;
};

/**
 * Create a PayPal Order via the v2 Checkout API. Returns the `approve` link
 * that the guest must visit to complete payment. Throws a typed
 * {@link BookingError} on any non-2xx so the route handler can surface a
 * clean user-facing message without leaking provider internals.
 */
export async function createPayPalOrder(input: CreateOrderInput): Promise<CreatedOrder> {
  const token = await getAccessToken(input.cfg);

  const res = await fetch(`${input.cfg.baseUrl}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      "PayPal-Request-Id": input.bookingReference,
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: input.bookingReference,
          invoice_id: input.bookingReference,
          amount: {
            currency_code: input.currency,
            value: input.amount,
          },
        },
      ],
      application_context: {
        brand_name: "Gravity Lines",
        user_action: "PAY_NOW",
        shipping_preference: "NO_SHIPPING",
        return_url: input.returnUrl,
        cancel_url: input.cancelUrl,
      },
    }),
    cache: "no-store",
  });

  const raw = (await res.json().catch(() => null)) as PayPalOrderResponse | null;

  if (!res.ok || !raw || !raw.id || !raw.links) {
    throw BookingError.paymentProvider({
      status: res.status,
      // PayPal returns structured error bodies — keep them server-side only.
      providerBody: raw,
    });
  }

  const approve = raw.links.find((l) => l.rel === "approve" || l.rel === "payer-action");
  if (!approve) {
    throw BookingError.paymentProvider("PayPal response missing approval link");
  }

  return {
    orderId: raw.id,
    approvalUrl: approve.href,
    rawResponse: raw as unknown as Record<string, unknown>,
  };
}

export type CaptureResult = {
  captureId: string;
  status: string;
  alreadyCaptured: boolean;
  rawResponse: Record<string, unknown>;
};

/**
 * Capture a previously-approved PayPal Order. Handles PayPal's natural
 * idempotency: re-capturing an already-captured order returns 422
 * ORDER_ALREADY_CAPTURED, which we resolve by fetching the order and
 * extracting the existing capture id. The `PayPal-Request-Id` header gives
 * us a second layer of idempotency at the provider for retry storms.
 */
export async function capturePayPalOrder(
  cfg: PayPalConfig,
  orderId: string,
): Promise<CaptureResult> {
  const token = await getAccessToken(cfg);

  const res = await fetch(`${cfg.baseUrl}/v2/checkout/orders/${orderId}/capture`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      "PayPal-Request-Id": `capture:${orderId}`,
    },
    // Empty body — purchase units came in at create-time.
    body: "{}",
    cache: "no-store",
  });

  const raw = (await res.json().catch(() => null)) as PayPalOrderResponse | null;

  if (res.status === 201 && raw) {
    const capture = raw.purchase_units?.[0]?.payments?.captures?.[0];
    if (!capture?.id) {
      throw BookingError.paymentProvider("PayPal capture response missing capture id");
    }
    return {
      captureId: capture.id,
      status: capture.status ?? "COMPLETED",
      alreadyCaptured: false,
      rawResponse: raw as unknown as Record<string, unknown>,
    };
  }

  // PayPal returns 422 with name=UNPROCESSABLE_ENTITY and details[0].issue
  // ===" ORDER_ALREADY_CAPTURED" on duplicate captures. Treat as success.
  if (res.status === 422 && isAlreadyCaptured(raw)) {
    const existing = await getPayPalOrder(cfg, orderId);
    const capture = existing.purchase_units?.[0]?.payments?.captures?.[0];
    if (!capture?.id) {
      throw BookingError.paymentProvider("Already-captured order missing capture id");
    }
    return {
      captureId: capture.id,
      status: capture.status ?? "COMPLETED",
      alreadyCaptured: true,
      rawResponse: existing as unknown as Record<string, unknown>,
    };
  }

  throw BookingError.paymentProvider({
    status: res.status,
    providerBody: raw,
  });
}

/** Fetch a PayPal order — used to recover capture details after duplicates. */
export async function getPayPalOrder(
  cfg: PayPalConfig,
  orderId: string,
): Promise<PayPalOrderResponse> {
  const token = await getAccessToken(cfg);
  const res = await fetch(`${cfg.baseUrl}/v2/checkout/orders/${orderId}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });
  const raw = (await res.json().catch(() => null)) as PayPalOrderResponse | null;
  if (!res.ok || !raw) {
    throw BookingError.paymentProvider({
      status: res.status,
      providerBody: raw,
    });
  }
  return raw;
}

export type WebhookHeaders = {
  authAlgo: string | null;
  certUrl: string | null;
  transmissionId: string | null;
  transmissionSig: string | null;
  transmissionTime: string | null;
};

/**
 * Verify an inbound webhook against PayPal's signature service. Fails closed:
 * any missing header, transport error, or non-SUCCESS verification status is
 * treated as invalid. The unparsed JSON event body is passed back to PayPal
 * verbatim — re-serialising would change byte order and break signing.
 */
export async function verifyWebhookSignature(
  cfg: PayPalConfig,
  webhookId: string,
  headers: WebhookHeaders,
  event: unknown,
): Promise<boolean> {
  if (
    !headers.authAlgo ||
    !headers.certUrl ||
    !headers.transmissionId ||
    !headers.transmissionSig ||
    !headers.transmissionTime
  ) {
    return false;
  }

  const token = await getAccessToken(cfg);
  const res = await fetch(`${cfg.baseUrl}/v1/notifications/verify-webhook-signature`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      auth_algo: headers.authAlgo,
      cert_url: headers.certUrl,
      transmission_id: headers.transmissionId,
      transmission_sig: headers.transmissionSig,
      transmission_time: headers.transmissionTime,
      webhook_id: webhookId,
      webhook_event: event,
    }),
    cache: "no-store",
  });

  if (!res.ok) return false;
  const body = (await res.json().catch(() => null)) as
    | { verification_status?: string }
    | null;
  return body?.verification_status === "SUCCESS";
}

function isAlreadyCaptured(raw: PayPalOrderResponse | null): boolean {
  if (!raw) return false;
  const details = (raw as unknown as { details?: Array<{ issue?: string }> }).details;
  return Array.isArray(details) && details.some((d) => d.issue === "ORDER_ALREADY_CAPTURED");
}
