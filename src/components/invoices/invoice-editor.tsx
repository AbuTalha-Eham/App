"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Send } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Invoice } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineItemsEditor } from "@/components/line-items-editor";
import { useToast } from "@/components/ui/toast";
import { uid } from "@/lib/utils";

function isoDateInput(iso: string): string {
  return iso.slice(0, 10);
}

export function InvoiceEditor({
  mode,
  invoice: existing,
  onDone,
}: {
  mode: "new" | "edit";
  invoice?: Invoice;
  onDone?: () => void;
}) {
  const router = useRouter();
  const { db, upsertInvoice } = useStore();
  const { toast } = useToast();

  const [draft, setDraft] = useState<Invoice>(() => {
    if (existing) return structuredClone(existing);
    const now = new Date();
    const due = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    return {
      id: uid("inv"),
      number: `INV-${2090 + db.invoices.length}`,
      customerId: db.customers[0]?.id ?? "",
      estimateId: null,
      title: "",
      status: "draft",
      lineItems: [{ id: uid("li"), description: "", quantity: 1, unitPrice: 0 }],
      taxRate: db.settings.defaultTaxRate,
      payments: [],
      issuedAt: now.toISOString(),
      dueDate: due.toISOString(),
      notes: null,
      createdAt: now.toISOString(),
    };
  });
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof Invoice>(key: K, value: Invoice[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  function save(send: boolean) {
    if (!draft.customerId) {
      toast({ title: "Select a customer", variant: "warning" });
      return;
    }
    if (!draft.title.trim()) {
      toast({ title: "Add an invoice title", variant: "warning" });
      return;
    }
    if (draft.lineItems.length === 0) {
      toast({ title: "Add at least one line item", variant: "warning" });
      return;
    }
    setSaving(true);
    const next: Invoice = {
      ...draft,
      title: draft.title.trim(),
      status: send && draft.status === "draft" ? "sent" : draft.status,
    };
    upsertInvoice(next);
    toast({
      title: send ? "Invoice sent" : mode === "new" ? "Invoice created" : "Invoice saved",
      variant: "success",
    });
    setSaving(false);
    if (onDone) onDone();
    else router.push(`/invoices/${next.id}`);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label required>Customer</Label>
                <Select value={draft.customerId} onChange={(e) => set("customerId", e.target.value)}>
                  {db.customers.length === 0 ? <option value="">No customers</option> : null}
                  {db.customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label required>Title</Label>
                <Input
                  value={draft.title}
                  onChange={(e) => set("title", e.target.value)}
                  placeholder="e.g. Deck staining"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Issue date</Label>
                <Input
                  type="date"
                  value={isoDateInput(draft.issuedAt)}
                  onChange={(e) =>
                    set("issuedAt", e.target.value ? new Date(e.target.value).toISOString() : draft.issuedAt)
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Due date</Label>
                <Input
                  type="date"
                  value={isoDateInput(draft.dueDate)}
                  onChange={(e) =>
                    set("dueDate", e.target.value ? new Date(e.target.value).toISOString() : draft.dueDate)
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Line items</CardTitle>
          </CardHeader>
          <CardContent>
            <LineItemsEditor
              items={draft.lineItems}
              taxRate={draft.taxRate}
              onChange={(items) => set("lineItems", items)}
              onTaxRateChange={(rate) => set("taxRate", rate)}
            />
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              value={draft.notes ?? ""}
              onChange={(e) => set("notes", e.target.value || null)}
              rows={3}
              placeholder="Payment terms, thank-you message, etc."
            />
          </CardContent>
        </Card>

        <div className="flex flex-col gap-2">
          <Button onClick={() => save(true)} loading={saving}>
            <Send className="h-4 w-4" /> Save &amp; mark sent
          </Button>
          <Button variant="outline" onClick={() => save(false)} loading={saving}>
            <Save className="h-4 w-4" /> Save draft
          </Button>
          {onDone ? (
            <Button variant="ghost" onClick={onDone}>
              Cancel
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
