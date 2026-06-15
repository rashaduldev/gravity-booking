import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Trend = {
  /** e.g. "+12.4%" or "-3 vs last week". The sign drives the colour. */
  label: string;
  direction: "up" | "down" | "flat";
};

type Props = {
  label: string;
  value: string;
  hint?: string;
  trend?: Trend;
  Icon?: LucideIcon;
};

/** Compact KPI tile. Server-rendered — pass formatted strings, not raw numbers. */
export function StatCard({ label, value, hint, trend, Icon }: Props) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-2 p-5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">
            {label}
          </p>
          {Icon && (
            <span className="inline-flex size-8 items-center justify-center rounded-md bg-neutral-100 text-neutral-700">
              <Icon className="size-4" aria-hidden />
            </span>
          )}
        </div>
        <p className="text-2xl font-semibold tracking-tight text-neutral-900">{value}</p>
        <div className="flex items-center justify-between text-xs">
          {trend ? (
            <span
              className={cn(
                "font-medium",
                trend.direction === "up" && "text-emerald-600",
                trend.direction === "down" && "text-red-600",
                trend.direction === "flat" && "text-neutral-500",
              )}
            >
              {trend.label}
            </span>
          ) : (
            <span />
          )}
          {hint && <span className="text-neutral-500">{hint}</span>}
        </div>
      </CardContent>
    </Card>
  );
}
