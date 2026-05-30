"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Pencil,
  Trash2,
  Plus,
  FileText,
  Receipt,
  CalendarDays,
  MessageSquarePlus,
  CheckCircle2,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { DataReady } from "@/components/data-ready";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "@/components/status-badge";
import { CustomerForm } from "@/components/customers/customer-form";
import { useToast } from "@/components/ui/toast";
import { estimateTotals, invoiceTotals, invoiceBalance, effectiveInvoiceStatus } from "@/lib/calc";
import { formatCurrency, formatDate, formatDateTime, formatRelative, humanize } from "@/lib/utils";

export default function CustomerDetailPage() {
  return (
    <DataReady fallback={<div className="h-96" />}>
      <CustomerDetail />
    </DataReady>
  );
}

function CustomerDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const {
    db,
    deleteCustomer,
    addCustomerNote,
    markContacted,
  } = useStore();

  const customer = useMemo(
    () => db.customers.find((c) => c.id === params.id),
    [db.customers, params.id],
  );

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [noteBody, setNoteBody] = useState("");

  const related = useMemo(() => {
    if (!customer) return { jobs: [], estimates: [], invoices: [] };
    return {
      jobs: db.jobs
        .filter((j) => j.customerId === customer.id)
        .sort((a, b) => new Date(b.start).getTime() - new Date(a.start).getTime()),
      estimates: db.estimates
        .filter((e) => e.customerId === customer.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
      invoices: db.invoices
        .filter((i) => i.customerId === customer.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    };
  }, [customer, db.jobs, db.estimates, db.invoices]);

  if (!customer) {
    return (
      <EmptyState
        icon={FileText}
        title="Customer not found"
        description="This customer may have been deleted."
        action={
          <Link href="/customers" className={buttonVariants({ variant: "outline" })}>
            <ArrowLeft className="h-4 w-4" /> Back to customers
          </Link>
        }
      />
    );
  }

  const addressParts = [customer.address, customer.city, customer.state, customer.zip].filter(
    Boolean,
  );

  function handleAddNote() {
    const body = noteBody.trim();
    if (!body) return;
    addCustomerNote(customer!.id, body);
    setNoteBody("");
    toast({ title: "Note added", variant: "success" });
  }

  return (
    <div className="space-y-6">
      <Link
        href="/customers"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Customers
      </Link>

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={customer.name} className="h-14 w-14 text-lg" />
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                {customer.name}
              </h1>
              <StatusBadge kind="customer" status={customer.status} />
            </div>
            {customer.company ? (
              <p className="text-sm text-muted-foreground">{customer.company}</p>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => markContacted(customer.id)}>
            <CheckCircle2 className="h-4 w-4" /> Log contact
          </Button>
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil className="h-4 w-4" /> Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-4 w-4" /> Delete
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left column: contact + notes */}
        <div className="space-y-6 lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Contact</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {customer.email ? (
                <a
                  href={`mailto:${customer.email}`}
                  className="flex items-center gap-2.5 text-foreground hover:text-primary"
                >
                  <Mail className="h-4 w-4 text-muted-foreground" /> {customer.email}
                </a>
              ) : null}
              {customer.phone ? (
                <a
                  href={`tel:${customer.phone}`}
                  className="flex items-center gap-2.5 text-foreground hover:text-primary"
                >
                  <Phone className="h-4 w-4 text-muted-foreground" /> {customer.phone}
                </a>
              ) : null}
              {addressParts.length ? (
                <p className="flex items-start gap-2.5 text-foreground">
                  <MapPin className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <span>{addressParts.join(", ")}</span>
                </p>
              ) : null}
              <div className="grid grid-cols-2 gap-3 border-t border-border pt-3 text-muted-foreground">
                <div>
                  <p className="text-xs uppercase tracking-wide">Source</p>
                  <p className="text-foreground">{customer.source ? humanize(customer.source) : "—"}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide">Customer since</p>
                  <p className="text-foreground">{formatDate(customer.createdAt)}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide">Last contact</p>
                  <p className="text-foreground">
                    {customer.lastContactedAt ? formatRelative(customer.lastContactedAt) : "Never"}
                  </p>
                </div>
              </div>
              {customer.tags.length ? (
                <div className="flex flex-wrap gap-1 border-t border-border pt-3">
                  {customer.tags.map((t) => (
                    <Badge key={t} variant="secondary">
                      {t}
                    </Badge>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Textarea
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="Add a note about this customer…"
                  rows={3}
                />
                <Button size="sm" onClick={handleAddNote} disabled={!noteBody.trim()}>
                  <MessageSquarePlus className="h-4 w-4" /> Add note
                </Button>
              </div>
              {customer.notes.length ? (
                <ul className="space-y-3 border-t border-border pt-3">
                  {customer.notes.map((n) => (
                    <li key={n.id} className="text-sm">
                      <p className="text-foreground">{n.body}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {n.author} · {formatRelative(n.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No notes yet.</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column: activity */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Estimates</CardTitle>
              <Link
                href={`/estimates/new?customerId=${customer.id}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <Plus className="h-4 w-4" /> New estimate
              </Link>
            </CardHeader>
            <CardContent>
              {related.estimates.length ? (
                <ul className="divide-y divide-border">
                  {related.estimates.map((e) => (
                    <li key={e.id}>
                      <Link
                        href={`/estimates/${e.id}`}
                        className="-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-2.5 hover:bg-accent"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {e.number} · {e.title || "Untitled"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatCurrency(estimateTotals(e).total)} · {formatDate(e.createdAt)}
                          </p>
                        </div>
                        <StatusBadge kind="estimate" status={e.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No estimates for this customer yet.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Invoices</CardTitle>
            </CardHeader>
            <CardContent>
              {related.invoices.length ? (
                <ul className="divide-y divide-border">
                  {related.invoices.map((i) => (
                    <li key={i.id}>
                      <Link
                        href={`/invoices/${i.id}`}
                        className="-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-2.5 hover:bg-accent"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {i.number} · {i.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatCurrency(invoiceTotals(i).total)} total ·{" "}
                            {formatCurrency(invoiceBalance(i))} due
                          </p>
                        </div>
                        <StatusBadge kind="invoice" status={effectiveInvoiceStatus(i)} />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No invoices yet.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Service history</CardTitle>
              <Link
                href="/schedule"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <CalendarDays className="h-4 w-4" /> Schedule
              </Link>
            </CardHeader>
            <CardContent>
              {related.jobs.length ? (
                <ul className="divide-y divide-border">
                  {related.jobs.map((j) => (
                    <li key={j.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">{j.title}</p>
                        <p className="text-xs text-muted-foreground">{formatDateTime(j.start)}</p>
                      </div>
                      <StatusBadge kind="job" status={j.status} />
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={Receipt}
                  title="No jobs yet"
                  description="Scheduled and completed jobs will show here."
                  className="py-8"
                />
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <CustomerForm open={editOpen} onClose={() => setEditOpen(false)} customer={customer} />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          deleteCustomer(customer.id);
          toast({ title: "Customer deleted", variant: "success" });
          router.push("/customers");
        }}
        title={`Delete ${customer.name}?`}
        description="This removes the customer from your database. Related estimates, invoices, and jobs are not deleted."
        confirmLabel="Delete customer"
      />
    </div>
  );
}
