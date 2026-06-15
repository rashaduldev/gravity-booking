/**
 * Typed booking-creation failure. `userMessage` is safe to surface in the API
 * response; the `cause` is logged server-side but never leaked. Use the static
 * helpers below to ensure consistent status codes across call sites.
 */
export class BookingError extends Error {
  readonly status: number;
  readonly userMessage: string;
  readonly code: BookingErrorCode;

  constructor(code: BookingErrorCode, status: number, userMessage: string, cause?: unknown) {
    super(userMessage);
    this.code = code;
    this.status = status;
    this.userMessage = userMessage;
    if (cause !== undefined) this.cause = cause;
  }

  static invalidPayload(message = "Invalid booking data"): BookingError {
    return new BookingError("invalid_payload", 400, message);
  }
  static tenantNotFound(): BookingError {
    return new BookingError("tenant_not_found", 404, "Tenant not found");
  }
  static originForbidden(): BookingError {
    return new BookingError("origin_forbidden", 403, "Origin not allowed");
  }
  static resourceNotFound(): BookingError {
    return new BookingError("resource_not_found", 404, "Resource not found");
  }
  static slotUnavailable(): BookingError {
    return new BookingError(
      "slot_unavailable",
      409,
      "This date is no longer available. Please pick another.",
    );
  }
  static policyMismatch(): BookingError {
    return new BookingError(
      "policy_mismatch",
      409,
      "Policies have been updated since you accepted them. Please reload and try again.",
    );
  }
  static paymentProvider(cause?: unknown): BookingError {
    return new BookingError(
      "payment_provider",
      502,
      "Payment provider is unavailable. Please try again in a moment.",
      cause,
    );
  }
  static internal(cause?: unknown): BookingError {
    return new BookingError(
      "internal",
      500,
      "Booking failed unexpectedly. Please try again.",
      cause,
    );
  }
}

export type BookingErrorCode =
  | "invalid_payload"
  | "tenant_not_found"
  | "origin_forbidden"
  | "resource_not_found"
  | "slot_unavailable"
  | "policy_mismatch"
  | "payment_provider"
  | "internal";

export function isBookingError(err: unknown): err is BookingError {
  return err instanceof BookingError;
}
