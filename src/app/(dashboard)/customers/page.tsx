"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Users, Mail, Phone } from "lucide-react";
import { useStore } from "@/lib/store";
import type { CustomerStatus } from "@/lib/types";
import { DataReady } from "@/components/data-ready";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/status-badge";
import { CustomerForm } from "@/components/customers/customer-form";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatRelative } from "@/lib/utils";

type Filter = "all" | CustomerStatus;

export default function CustomersPage() {
  return (
    <DataReady>
      <CustomersContent />
    </DataReady>
  );
}

function CustomersContent() {
  const router = useRouter();
  const { db } = useStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [formOpen, setFormOpen] = useState(false);

  const counts = useMemo(
    () => ({
      all: db.customers.length,
      lead: db.customers.filter((c) => c.status === "lead").length,
      active: db.customers.filter((c) => c.status === "active").length,
      inactive: db.customers.filter((c) => c.status === "inactive").length,
    }),
    [db.customers],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.customers
      .filter((c) => (filter === "all" ? true : c.status === filter))
      .filter((c) =>
        q
          ? [c.name, c.company, c.email, c.phone, c.city]
              .filter(Boolean)
              .some((v) => v!.toLowerCase().includes(q))
          : true,
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [db.customers, query, filter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description="Your customer database, leads, and contact history."
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="h-4 w-4" />
            New customer
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={filter}
          onChange={(v) => setFilter(v as Filter)}
          items={[
            { value: "all", label: "All", count: counts.all },
            { value: "lead", label: "Leads", count: counts.lead },
            { value: "active", label: "Active", count: counts.active },
            { value: "inactive", label: "Inactive", count: counts.inactive },
          ]}
        />
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customers…"
            className="pl-9"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title={query ? "No matching customers" : "No customers yet"}
          description={
            query
              ? "Try a different search term or clear the filter."
              : "Add your first customer to start tracking jobs and estimates."
          }
          action={
            !query ? (
              <Button onClick={() => setFormOpen(true)}>
                <Plus className="h-4 w-4" />
                New customer
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead className="hidden md:table-cell">Contact</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden lg:table-cell">Tags</TableHead>
                <TableHead className="hidden sm:table-cell">Last contact</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((c) => (
                <TableRow
                  key={c.id}
                  className="cursor-pointer"
                  onClick={() => router.push(`/customers/${c.id}`)}
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar name={c.name} />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{c.name}</p>
                        {c.company ? (
                          <p className="truncate text-xs text-muted-foreground">{c.company}</p>
                        ) : null}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <div className="space-y-0.5 text-sm text-muted-foreground">
                      {c.email ? (
                        <p className="flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5" /> {c.email}
                        </p>
                      ) : null}
                      {c.phone ? (
                        <p className="flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5" /> {c.phone}
                        </p>
                      ) : null}
                      {!c.email && !c.phone ? <span>—</span> : null}
                    </div>
                  </TableCell>
                  <TableCell>
                    <StatusBadge kind="customer" status={c.status} />
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <div className="flex flex-wrap gap-1">
                      {c.tags.length ? (
                        c.tags.map((t) => (
                          <Badge key={t} variant="secondary">
                            {t}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-sm text-muted-foreground">—</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground sm:table-cell">
                    {c.lastContactedAt ? formatRelative(c.lastContactedAt) : "Never"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <CustomerForm open={formOpen} onClose={() => setFormOpen(false)} />
    </div>
  );
}
