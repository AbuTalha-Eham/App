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
  Send,
  CheckCircle2,
  XCircle,
  ReceiptText,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { DataReady } from "@/components/data-ready";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "@/components/status-badge";
import { EstimateEditor } from "@/components/estimates/estimate-editor";
import { DocumentView } from "@/components/document-view";
import { useToast } from "@/components/ui/toast";
import { estimateTotals } from "@/lib/calc";
import { formatCurrency } from "@/lib/utils";
import type { EstimateStatus } from "@/lib/types";

export default function EstimateDetailPage() {
  return (
    <DataReady fallback={<div className="h-96" />}>
      <EstimateDetail />
    </DataReady>
  );
}

function EstimateDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const { db, updateEstimate, deleteEstimate, convertEstimateToInvoice } = useStore();

  const estimate = useMemo(
    () => db.estimates.find((e) => e.id === params.id),
    [db.estimates, params.id],
  );
  const customer = useMemo(
    () => db.customers.find((c) => c.id === estimate?.customerId),
    [db.customers, estimate],
  );

  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (!estimate) {
    return (
      <EmptyState
        icon={ReceiptText}
        title="Estimate not found"
        description="This estimate may have been deleted."
        action={
          <Link href="/estimates" className={buttonVariants({ variant: "outline" })}>
            <ArrowLeft className="h-4 w-4" /> Back to estimates
          </Link>
        }
      />
    );
  }

  const totals = estimateTotals(estimate);

  function setStatus(status: EstimateStatus) {
    const decided = status === "accepted" || status === "declined";
    updateEstimate(estimate!.id, {
      status,
      sentAt: status === "sent" ? new Date().toISOString() : estimate!.sentAt,
      decidedAt: decided ? new Date().toISOString() : estimate!.decidedAt,
    });
    toast({ title: `Estimate marked ${status}`, variant: "success" });
  }

  function emailToCustomer() {
    const to = customer?.email ?? "";
    const subject = `Your estimate from ${db.settings.businessName} — ${estimate!.number}`;
    const body = [
      `Hi ${customer?.name ?? "there"},`,
      "",
      `Please find your estimate "${estimate!.title}" for ${formatCurrency(totals.total)}.`,
      "",
      estimate!.scopeOfWork,
      "",
      `Valid until ${new Date(estimate!.validUntil).toLocaleDateString()}.`,
      "",
      `Thank you,`,
      db.settings.businessName,
    ].join("\n");
    window.location.href = `mailto:${to}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(body)}`;
    if (estimate!.status === "draft") setStatus("sent");
  }

  function convert() {
    const invoice = convertEstimateToInvoice(estimate!.id);
    if (invoice) {
      toast({
        title: "Invoice created",
        description: `${invoice.number} from ${estimate!.number}.`,
        variant: "success",
      });
      router.push(`/invoices/${invoice.id}`);
    }
  }

  if (editing) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to estimate
        </button>
        <EstimateEditor mode="edit" estimate={estimate} onDone={() => setEditing(false)} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Action bar */}
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/estimates"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Estimates
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {estimate.status === "draft" ? (
            <Button size="sm" onClick={() => setStatus("sent")}>
              <Send className="h-4 w-4" /> Mark sent
            </Button>
          ) : null}
          {estimate.status === "sent" ? (
            <>
              <Button size="sm" variant="success" onClick={() => setStatus("accepted")}>
                <CheckCircle2 className="h-4 w-4" /> Accepted
              </Button>
              <Button size="sm" variant="outline" onClick={() => setStatus("declined")}>
                <XCircle className="h-4 w-4" /> Declined
              </Button>
            </>
          ) : null}
          {estimate.status === "accepted" || estimate.status === "sent" ? (
            <Button size="sm" variant="outline" onClick={convert}>
              <ReceiptText className="h-4 w-4" /> Convert to invoice
            </Button>
          ) : null}
          <Button size="sm" variant="outline" onClick={emailToCustomer}>
            <Mail className="h-4 w-4" /> Email
          </Button>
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
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {estimate.number}
        </h1>
        <StatusBadge kind="estimate" status={estimate.status} />
      </div>

      {/* Printable document */}
      <Card className="print-page mx-auto max-w-3xl p-8 sm:p-10">
        <DocumentView
          kind="ESTIMATE"
          docNumber={estimate.number}
          settings={db.settings}
          customer={customer}
          title={estimate.title}
          scopeOfWork={estimate.scopeOfWork}
          lineItems={estimate.lineItems}
          taxRate={estimate.taxRate}
          notes={estimate.notes}
          meta={[
            { label: "Issued", value: new Date(estimate.createdAt).toLocaleDateString() },
            { label: "Valid until", value: new Date(estimate.validUntil).toLocaleDateString() },
          ]}
        />
      </Card>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          deleteEstimate(estimate.id);
          toast({ title: "Estimate deleted", variant: "success" });
          router.push("/estimates");
        }}
        title={`Delete ${estimate.number}?`}
        description="This permanently removes the estimate."
        confirmLabel="Delete estimate"
      />
    </div>
  );
}
