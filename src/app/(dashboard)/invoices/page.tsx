"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Search, Receipt, Wallet, AlertCircle, CheckCircle2 } from "lucide-react";
import { useStore, customerName } from "@/lib/store";
import { DataReady } from "@/components/data-ready";
import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  effectiveInvoiceStatus,
  invoiceBalance,
  invoiceTotals,
} from "@/lib/calc";
import { formatCurrency, formatDate, sum } from "@/lib/utils";

type Filter = "all" | "unpaid" | "overdue" | "paid" | "draft";

export default function InvoicesPage() {
  return (
    <DataReady>
      <InvoicesContent />
    </DataReady>
  );
}

function InvoicesContent() {
  const router = useRouter();
  const { db } = useStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const enriched = useMemo(
    () =>
      db.invoices.map((inv) => ({
        inv,
        eff: effectiveInvoiceStatus(inv),
        balance: invoiceBalance(inv),
        total: invoiceTotals(inv).total,
      })),
    [db.invoices],
  );

  const summary = useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const outstanding = sum(enriched.map((e) => e.balance));
    const overdue = sum(enriched.filter((e) => e.eff === "overdue").map((e) => e.balance));
    const paidThisMonth = sum(
      db.invoices.flatMap((i) =>
        i.payments.filter((p) => new Date(p.date).getTime() >= monthStart).map((p) => p.amount),
      ),
    );
    return { outstanding, overdue, paidThisMonth };
  }, [enriched, db.invoices]);

  const counts = useMemo(() => {
    const c = { all: enriched.length, unpaid: 0, overdue: 0, paid: 0, draft: 0 };
    for (const e of enriched) {
      if (e.eff === "overdue") c.overdue += 1;
      if (e.eff === "paid") c.paid += 1;
      if (e.eff === "draft") c.draft += 1;
      if (e.balance > 0 && e.eff !== "draft" && e.eff !== "void") c.unpaid += 1;
    }
    return c;
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched
      .filter(({ inv, eff, balance }) => {
        if (filter === "unpaid") return balance > 0 && eff !== "draft" && eff !== "void";
        if (filter === "overdue") return eff === "overdue";
        if (filter === "paid") return eff === "paid";
        if (filter === "draft") return eff === "draft";
        return true;
      })
      .filter(({ inv }) =>
        q
          ? [inv.number, inv.title, customerName(db, inv.customerId)].some((v) =>
              v.toLowerCase().includes(q),
            )
          : true,
      )
      .sort((a, b) => new Date(b.inv.createdAt).getTime() - new Date(a.inv.createdAt).getTime());
  }, [enriched, filter, query, db]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoices"
        description="Bill customers, track payments, and chase outstanding balances."
        actions={
          <Link href="/invoices/new" className={buttonVariants()}>
            <Plus className="h-4 w-4" /> New invoice
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Outstanding" value={formatCurrency(summary.outstanding)} icon={Wallet} />
        <StatCard
          label="Overdue"
          value={formatCurrency(summary.overdue)}
          icon={AlertCircle}
          hint={`${counts.overdue} invoices`}
        />
        <StatCard
          label="Collected this month"
          value={formatCurrency(summary.paidThisMonth)}
          icon={CheckCircle2}
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={filter}
          onChange={(v) => setFilter(v as Filter)}
          items={[
            { value: "all", label: "All", count: counts.all },
            { value: "unpaid", label: "Unpaid", count: counts.unpaid },
            { value: "overdue", label: "Overdue", count: counts.overdue },
            { value: "paid", label: "Paid", count: counts.paid },
            { value: "draft", label: "Draft", count: counts.draft },
          ]}
        />
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search invoices…"
            className="pl-9"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title={query ? "No matching invoices" : "No invoices yet"}
          description={
            query ? "Try a different search term." : "Create an invoice or convert an accepted estimate."
          }
          action={
            !query ? (
              <Link href="/invoices/new" className={buttonVariants()}>
                <Plus className="h-4 w-4" /> New invoice
              </Link>
            ) : undefined
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead className="hidden md:table-cell">Customer</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden sm:table-cell">Due</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(({ inv, eff, total, balance }) => (
                <TableRow
                  key={inv.id}
                  className="cursor-pointer"
                  onClick={() => router.push(`/invoices/${inv.id}`)}
                >
                  <TableCell>
                    <p className="font-medium text-foreground">{inv.number}</p>
                    <p className="truncate text-xs text-muted-foreground">{inv.title}</p>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                    {customerName(db, inv.customerId)}
                  </TableCell>
                  <TableCell className="text-right font-medium text-foreground">
                    {formatCurrency(total)}
                  </TableCell>
                  <TableCell className="text-right text-foreground">
                    {formatCurrency(balance)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge kind="invoice" status={eff} />
                  </TableCell>
                  <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground sm:table-cell">
                    {formatDate(inv.dueDate)}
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
