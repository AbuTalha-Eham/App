"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Search, FileText } from "lucide-react";
import { useStore, customerName } from "@/lib/store";
import type { EstimateStatus } from "@/lib/types";
import { DataReady } from "@/components/data-ready";
import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { estimateTotals } from "@/lib/calc";
import { formatCurrency, formatDate } from "@/lib/utils";

type Filter = "all" | EstimateStatus;

export default function EstimatesPage() {
  return (
    <DataReady>
      <EstimatesContent />
    </DataReady>
  );
}

function EstimatesContent() {
  const router = useRouter();
  const { db } = useStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: db.estimates.length };
    for (const e of db.estimates) c[e.status] = (c[e.status] ?? 0) + 1;
    return c;
  }, [db.estimates]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.estimates
      .filter((e) => (filter === "all" ? true : e.status === filter))
      .filter((e) =>
        q
          ? [e.number, e.title, customerName(db, e.customerId)]
              .some((v) => v.toLowerCase().includes(q))
          : true,
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [db, query, filter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Estimates"
        description="Create AI-powered estimates and track their status."
        actions={
          <Link href="/estimates/new" className={buttonVariants()}>
            <Plus className="h-4 w-4" />
            New estimate
          </Link>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={filter}
          onChange={(v) => setFilter(v as Filter)}
          items={[
            { value: "all", label: "All", count: counts.all },
            { value: "draft", label: "Draft", count: counts.draft ?? 0 },
            { value: "sent", label: "Sent", count: counts.sent ?? 0 },
            { value: "accepted", label: "Accepted", count: counts.accepted ?? 0 },
            { value: "declined", label: "Declined", count: counts.declined ?? 0 },
          ]}
        />
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search estimates…"
            className="pl-9"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={query ? "No matching estimates" : "No estimates yet"}
          description={
            query
              ? "Try a different search term."
              : "Create your first AI-powered estimate in seconds."
          }
          action={
            !query ? (
              <Link href="/estimates/new" className={buttonVariants()}>
                <Plus className="h-4 w-4" /> New estimate
              </Link>
            ) : undefined
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Estimate</TableHead>
                <TableHead className="hidden md:table-cell">Customer</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden sm:table-cell">Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((e) => (
                <TableRow
                  key={e.id}
                  className="cursor-pointer"
                  onClick={() => router.push(`/estimates/${e.id}`)}
                >
                  <TableCell>
                    <p className="font-medium text-foreground">{e.number}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {e.title || "Untitled"}
                    </p>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                    {customerName(db, e.customerId)}
                  </TableCell>
                  <TableCell className="text-right font-medium text-foreground">
                    {formatCurrency(estimateTotals(e).total)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge kind="estimate" status={e.status} />
                  </TableCell>
                  <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground sm:table-cell">
                    {formatDate(e.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
