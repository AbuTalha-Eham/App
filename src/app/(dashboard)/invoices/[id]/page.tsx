"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Pencil,
  Printer,
  Mail,
  Trash2,
  CreditCard,
  CheckCircle2,
  Receipt,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { DataReady } from "@/components/data-ready";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "@/components/status-badge";
import { DocumentView } from "@/components/document-view";
import { InvoiceEditor } from "@/components/invoices/invoice-editor";
import { PaymentDialog } from "@/components/invoices/payment-dialog";
import { useToast } from "@/components/ui/toast";
import {
  effectiveInvoiceStatus,
  invoiceBalance,
  invoicePaid,
  invoiceTotals,
} from "@/lib/calc";
import { formatCurrency, formatDate, humanize } from "@/lib/utils";

export default function InvoiceDetailPage() {
  return (
    <DataReady fallback={<div className="h-96" />}>
      <InvoiceDetail />
    </DataReady>
  );
}

function InvoiceDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const { db, deleteInvoice, addPayment } = useStore();

  const invoice = useMemo(
    () => db.invoices.find((i) => i.id === params.id),
    [db.invoices, params.id],
  );
  const customer = useMemo(
    () => db.customers.find((c) => c.id === invoice?.customerId),
    [db.customers, invoice],
  );

  const [editing, setEditing] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (!invoice) {
    return (
      <EmptyState
        icon={Receipt}
        title="Invoice not found"
        description="This invoice may have been deleted."
        action={
          <Link href="/invoices" className={buttonVariants({ variant: "outline" })}>
            <ArrowLeft className="h-4 w-4" /> Back to invoices
          </Link>
        }
      />
    );
  }

  const totals = invoiceTotals(invoice);
  const paid = invoicePaid(invoice);
  const balance = invoiceBalance(invoice);
  const eff = effectiveInvoiceStatus(invoice);

  function sendReminder() {
    const to = customer?.email ?? "";
    const subject = `Payment reminder — ${invoice!.number}`;
    const body = [
      `Hi ${customer?.name ?? "there"},`,
      "",
      `This is a friendly reminder that invoice ${invoice!.number} for ${formatCurrency(
        totals.total,
      )} has an outstanding balance of ${formatCurrency(balance)}.`,
      `It was due ${formatDate(invoice!.dueDate)}.`,
      "",
      "You can reply to this email with any questions. Thank you!",
      "",
      db.settings.businessName,
    ].join("\n");
    window.location.href = `mailto:${to}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(body)}`;
  }

  function markPaid() {
    if (balance <= 0) {
      toast({ title: "Already paid in full", variant: "default" });
      return;
    }
    addPayment(invoice!.id, {
      amount: balance,
      method: "other",
      date: new Date().toISOString(),
      reference: "Marked paid",
    });
    toast({ title: "Invoice marked paid", variant: "success" });
  }

  if (editing) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to invoice
        </button>
        <InvoiceEditor mode="edit" invoice={invoice} onDone={() => setEditing(false)} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/invoices"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Invoices
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {balance > 0 ? (
            <>
              <Button size="sm" onClick={() => setPayOpen(true)}>
                <CreditCard className="h-4 w-4" /> Record payment
              </Button>
              <Button size="sm" variant="success" onClick={markPaid}>
                <CheckCircle2 className="h-4 w-4" /> Mark paid
              </Button>
              <Button size="sm" variant="outline" onClick={sendReminder}>
                <Mail className="h-4 w-4" /> Send reminder
              </Button>
            </>
          ) : null}
          <Button size="sm" variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> PDF
          </Button>
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            <Pencil className="h-4 w-4" /> Edit
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="no-print flex items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{invoice.number}</h1>
        <StatusBadge kind="invoice" status={eff} />
      </div>

      <Card className="print-page mx-auto max-w-3xl p-8 sm:p-10">
        <DocumentView
          kind="INVOICE"
          docNumber={invoice.number}
          settings={db.settings}
          customer={customer}
          title={invoice.title}
          lineItems={invoice.lineItems}
          taxRate={invoice.taxRate}
          notes={invoice.notes}
          meta={[
            { label: "Issued", value: formatDate(invoice.issuedAt) },
            { label: "Due", value: formatDate(invoice.dueDate) },
          ]}
          extra={
            paid > 0 ? (
              <div className="mt-4 flex justify-end">
                <div className="w-full max-w-xs space-y-1.5 text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Amount paid</span>
                    <span className="tabular-nums text-success">-{formatCurrency(paid)}</span>
                  </div>
                  <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
                    <span>Balance due</span>
                    <span className="tabular-nums">{formatCurrency(balance)}</span>
                  </div>
                </div>
              </div>
            ) : null
          }
        />
      </Card>

      {/* Payments */}
      <Card className="no-print mx-auto max-w-3xl">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>Payments</CardTitle>
          {balance > 0 ? (
            <Button size="sm" variant="outline" onClick={() => setPayOpen(true)}>
              <CreditCard className="h-4 w-4" /> Record payment
            </Button>
          ) : null}
        </CardHeader>
        <CardContent>
          {invoice.payments.length ? (
            <ul className="divide-y divide-border">
              {invoice.payments
                .slice()
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .map((p) => (
                  <li key={p.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <p className="font-medium text-foreground">{formatCurrency(p.amount)}</p>
                      <p className="text-xs text-muted-foreground">
                        {humanize(p.method)}
                        {p.reference ? ` · ${p.reference}` : ""}
                      </p>
                    </div>
                    <span className="text-muted-foreground">{formatDate(p.date)}</span>
                  </li>
                ))}
            </ul>
          ) : (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No payments recorded yet.
            </p>
          )}
        </CardContent>
      </Card>

      <PaymentDialog open={payOpen} onClose={() => setPayOpen(false)} invoice={invoice} />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          deleteInvoice(invoice.id);
          toast({ title: "Invoice deleted", variant: "success" });
          router.push("/invoices");
        }}
        title={`Delete ${invoice.number}?`}
        description="This permanently removes the invoice and its payment records."
        confirmLabel="Delete invoice"
      />
    </div>
  );
}
