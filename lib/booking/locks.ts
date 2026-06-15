import "server-only";
import { sql } from "drizzle-orm";
import type { PgTransaction } from "drizzle-orm/pg-core";

/**
 * Take a transaction-scoped Postgres advisory lock keyed on
 * tenant + resource + date. Auto-releases on COMMIT/ROLLBACK.
 *
 * `hashtext()` returns a stable 32-bit int that fits in JS Number, so we can
 * pass the lock key straight through without BigInt gymnastics. Any concurrent
 * transaction asking for the same key blocks until we commit — capacity reads
 * inside the lock are guaranteed not to race against a parallel booking.
 */
export async function acquireBookingSlotLock(
  // Drizzle's transaction type is heavily generic; this loose signature is
  // intentional and only used as a query bus for `tx.execute(sql`...`)`.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  tx: PgTransaction<any, any, any>,
  tenantId: string,
  resourceId: string,
  date: string,
): Promise<void> {
  const key = `booking:${tenantId}:${resourceId}:${date}`;
  await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${key}))`);
}
