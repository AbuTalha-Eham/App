"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Users, FileText, Receipt, CalendarDays, CornerDownLeft } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useStore } from "@/lib/store";
import { customerName } from "@/lib/store";
import { cn, formatCurrency } from "@/lib/utils";
import { estimateTotals, invoiceTotals } from "@/lib/calc";

interface Result {
  id: string;
  label: string;
  sublabel: string;
  href: string;
  icon: typeof Users;
}

export function GlobalCommand() {
  const router = useRouter();
  const { db } = useStore();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = useMemo<Result[]>(() => {
    const q = query.trim().toLowerCase();
    const all: Result[] = [
      ...db.customers.map((c) => ({
        id: c.id,
        label: c.name,
        sublabel: [c.company, c.email].filter(Boolean).join(" · ") || "Customer",
        href: `/customers/${c.id}`,
        icon: Users,
      })),
      ...db.estimates.map((e) => ({
        id: e.id,
        label: `${e.number} — ${e.title || "Untitled estimate"}`,
        sublabel: `${customerName(db, e.customerId)} · ${formatCurrency(estimateTotals(e).total)}`,
        href: `/estimates/${e.id}`,
        icon: FileText,
      })),
      ...db.invoices.map((i) => ({
        id: i.id,
        label: `${i.number} — ${i.title}`,
        sublabel: `${customerName(db, i.customerId)} · ${formatCurrency(invoiceTotals(i).total)}`,
        href: `/invoices/${i.id}`,
        icon: Receipt,
      })),
      ...db.jobs.map((j) => ({
        id: j.id,
        label: j.title,
        sublabel: `${customerName(db, j.customerId)} · Schedule`,
        href: `/schedule`,
        icon: CalendarDays,
      })),
    ];
    if (!q) return all.slice(0, 7);
    return all
      .filter((r) => (r.label + " " + r.sublabel).toLowerCase().includes(q))
      .slice(0, 12);
  }, [db, query]);

  function go(href: string) {
    setOpen(false);
    setQuery("");
    router.push(href);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-9 w-full max-w-xs items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 text-sm text-muted-foreground transition-colors hover:bg-muted"
      >
        <Search className="h-4 w-4" />
        <span className="flex-1 text-left">Search…</span>
        <kbd className="hidden rounded border border-border bg-background px-1.5 font-mono text-[10px] sm:inline">
          ⌘K
        </kbd>
      </button>

      <Dialog open={open} onClose={() => setOpen(false)} hideClose className="max-w-xl p-0">
        <div className="flex items-center gap-2 border-b border-border px-4">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customers, estimates, invoices, jobs…"
            className="h-12 border-0 px-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
          />
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {results.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              No matches for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            results.map((r) => {
              const Icon = r.icon;
              return (
                <button
                  key={`${r.href}-${r.id}`}
                  type="button"
                  onClick={() => go(r.href)}
                  className={cn(
                    "group flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors hover:bg-accent",
                  )}
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-muted-foreground">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">
                      {r.label}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {r.sublabel}
                    </span>
                  </span>
                  <CornerDownLeft className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100" />
                </button>
              );
            })
          )}
        </div>
      </Dialog>
    </>
  );
}
