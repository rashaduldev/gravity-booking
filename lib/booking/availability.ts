import "server-only";
import { and, eq, gte, inArray, isNull, lte } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  availabilityBlocks,
  availabilityRules,
  bookings,
  resources,
  type AvailabilityBlock,
  type AvailabilityRule,
  type Resource,
} from "@/lib/db/schema";
import {
  dayOfWeekForDate,
  endOfDayInTz,
  enumerateDays,
  formatDateInTz,
  startOfDayInTz,
} from "./dates";

export type DayStatus = "available" | "fully_booked" | "blocked";

export type DayAvailability = {
  date: string;
  status: DayStatus;
  capacity: number;
  booked: number;
  remaining: number;
  price: string;
};

export type ResourceAvailability = {
  resourceId: string;
  resourceName: string;
  currency: string;
  days: DayAvailability[];
};

export type ResolveOptions = {
  /** Restrict to a single resource — defaults to all active tenant resources. */
  resourceId?: string;
  /** Hard cap on days returned per call. Defaults to {@link DEFAULT_MAX_DAYS}. */
  maxDays?: number;
};

export const DEFAULT_MAX_DAYS = 92; // ~3 months — bounds work and protects DB.
const ACTIVE_BOOKING_STATUSES = ["pending", "confirmed"] as const;

/**
 * Resolve calendar availability for a tenant across one or all of its resources.
 *
 * For each calendar date in [from, to] (in the tenant timezone) we evaluate, in
 * order: matching weekly rules → manual open/closed blocks → existing booked
 * party-size against resource capacity.
 *
 * The rule/block/booking reads are wrapped in a REPEATABLE READ, READ ONLY
 * transaction so the returned snapshot is internally consistent against
 * concurrent writes — the booked count cannot diverge from the capacity it
 * was compared against.
 */
export async function resolveAvailabilityForRange(
  tenantId: string,
  tenantTimezone: string,
  tenantCurrency: string,
  from: string,
  to: string,
  options: ResolveOptions = {},
): Promise<ResourceAvailability[]> {
  const maxDays = options.maxDays ?? DEFAULT_MAX_DAYS;
  const days = enumerateDays(from, to, maxDays);
  if (days.length === 0) return [];

  const rangeStart = startOfDayInTz(days[0]!, tenantTimezone);
  const rangeEnd = endOfDayInTz(days[days.length - 1]!, tenantTimezone);

  return db.transaction(
    async (tx) => {
      const resourceFilter = options.resourceId
        ? and(
            eq(resources.tenantId, tenantId),
            eq(resources.id, options.resourceId),
            isNull(resources.deletedAt),
          )
        : and(
            eq(resources.tenantId, tenantId),
            eq(resources.isActive, true),
            isNull(resources.deletedAt),
          );

      const resourceRows = await tx.select().from(resources).where(resourceFilter);
      if (resourceRows.length === 0) return [];

      const resourceIds = resourceRows.map((r) => r.id);

      const [ruleRows, blockRows, bookingRows] = await Promise.all([
        tx
          .select()
          .from(availabilityRules)
          .where(
            and(
              eq(availabilityRules.tenantId, tenantId),
              inArray(availabilityRules.resourceId, resourceIds),
            ),
          ),
        tx
          .select()
          .from(availabilityBlocks)
          .where(
            and(
              eq(availabilityBlocks.tenantId, tenantId),
              inArray(availabilityBlocks.resourceId, resourceIds),
              lte(availabilityBlocks.startsAt, rangeEnd),
              gte(availabilityBlocks.endsAt, rangeStart),
            ),
          ),
        tx
          .select({
            resourceId: bookings.resourceId,
            startsAt: bookings.startsAt,
            partySize: bookings.partySize,
          })
          .from(bookings)
          .where(
            and(
              eq(bookings.tenantId, tenantId),
              inArray(bookings.resourceId, resourceIds),
              inArray(bookings.status, ACTIVE_BOOKING_STATUSES),
              gte(bookings.startsAt, rangeStart),
              lte(bookings.startsAt, rangeEnd),
            ),
          ),
      ]);

      const takenLookup = new Map<string, number>();
      for (const row of bookingRows) {
        const dateStr = formatDateInTz(row.startsAt, tenantTimezone);
        const key = `${row.resourceId}|${dateStr}`;
        takenLookup.set(key, (takenLookup.get(key) ?? 0) + row.partySize);
      }

      return resourceRows.map((resource) =>
        composeResourceAvailability({
          resource,
          tenantTimezone,
          tenantCurrency,
          days,
          rules: ruleRows.filter((r) => r.resourceId === resource.id),
          blocks: blockRows.filter((b) => b.resourceId === resource.id),
          takenLookup,
        }),
      );
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}

type ComposeArgs = {
  resource: Resource;
  tenantTimezone: string;
  tenantCurrency: string;
  days: string[];
  rules: AvailabilityRule[];
  blocks: AvailabilityBlock[];
  takenLookup: Map<string, number>;
};

function composeResourceAvailability(args: ComposeArgs): ResourceAvailability {
  const { resource, tenantTimezone, tenantCurrency, days, rules, blocks, takenLookup } = args;

  const dayResults: DayAvailability[] = days.map((dateStr) => {
    const dayStart = startOfDayInTz(dateStr, tenantTimezone);
    const dayEnd = endOfDayInTz(dateStr, tenantTimezone);
    const dow = dayOfWeekForDate(dateStr);

    const hasRule = rules.some((r) => {
      if (r.dayOfWeek !== dow) return false;
      if (r.validFrom && dateStr < r.validFrom) return false;
      if (r.validUntil && dateStr > r.validUntil) return false;
      return true;
    });

    const overlapping = blocks.filter((b) => b.startsAt < dayEnd && b.endsAt > dayStart);
    const closedBlock = overlapping.some((b) => !b.isOpen);
    const openBlock = overlapping.some((b) => b.isOpen);

    let status: DayStatus;
    if (closedBlock) {
      status = "blocked";
    } else if (!hasRule && !openBlock) {
      status = "blocked";
    } else {
      status = "available";
    }

    const booked = takenLookup.get(`${resource.id}|${dateStr}`) ?? 0;
    const remaining = Math.max(0, resource.capacity - booked);
    if (status === "available" && remaining <= 0) status = "fully_booked";

    return {
      date: dateStr,
      status,
      capacity: resource.capacity,
      booked,
      remaining,
      price: resource.basePrice,
    };
  });

  return {
    resourceId: resource.id,
    resourceName: resource.name,
    currency: tenantCurrency,
    days: dayResults,
  };
}
