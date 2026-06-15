// Confusable characters (0/O, 1/I/L) removed so guests can read references aloud.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const LENGTH = 8;

function randomToken(length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += ALPHABET[bytes[i]! % ALPHABET.length];
  }
  return out;
}

/** Booking references look like `GL-7F3A2K9X`. Tenant-scoped uniqueness enforced by DB unique index. */
export function generateBookingReference(prefix = "GL"): string {
  return `${prefix}-${randomToken(LENGTH)}`;
}
