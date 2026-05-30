"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DataReady } from "@/components/data-ready";
import { PageHeader } from "@/components/page-header";
import { InvoiceEditor } from "@/components/invoices/invoice-editor";

export default function NewInvoicePage() {
  return (
    <DataReady>
      <div className="space-y-6">
        <Link
          href="/invoices"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Invoices
        </Link>
        <PageHeader title="New invoice" description="Bill a customer for completed work." />
        <InvoiceEditor mode="new" />
      </div>
    </DataReady>
  );
}
