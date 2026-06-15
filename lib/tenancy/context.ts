import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import type { Tenant } from "@/lib/db/schema";

type TenantContext = {
  tenant: Tenant;
};

const storage = new AsyncLocalStorage<TenantContext>();

/**
 * Run a piece of server code with the given tenant active. Deeply nested code
 * (queries, server actions, helpers) can read the tenant without prop-drilling.
 */
export function withTenant<T>(tenant: Tenant, fn: () => Promise<T> | T): Promise<T> | T {
  return storage.run({ tenant }, fn);
}

export function currentTenant(): Tenant {
  const ctx = storage.getStore();
  if (!ctx) {
    throw new Error(
      "No tenant in context. Wrap server work in withTenant(tenant, () => ...).",
    );
  }
  return ctx.tenant;
}

export function currentTenantOrNull(): Tenant | null {
  return storage.getStore()?.tenant ?? null;
}
