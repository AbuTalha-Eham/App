"use client";

import { formatCompactCurrency, formatCurrency } from "@/lib/utils";

export function RevenueChart({
  data,
}: {
  data: { label: string; value: number }[];
}) {
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="flex h-56 items-end gap-3">
      {data.map((d) => {
        const heightPct = Math.max(2, Math.round((d.value / max) * 100));
        return (
          <div key={d.label} className="group flex flex-1 flex-col items-center gap-2">
            <div className="relative flex w-full flex-1 items-end">
              <div
                className="w-full rounded-t-md bg-primary/80 transition-all group-hover:bg-primary"
                style={{ height: `${heightPct}%` }}
              >
                <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-popover px-2 py-1 text-xs font-medium text-popover-foreground opacity-0 shadow-md ring-1 ring-border transition-opacity group-hover:opacity-100">
                  {formatCurrency(d.value)}
                </div>
              </div>
            </div>
            <div className="text-center">
              <p className="text-xs font-medium text-muted-foreground">{d.label}</p>
              <p className="text-[10px] text-muted-foreground/70">
                {formatCompactCurrency(d.value)}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
