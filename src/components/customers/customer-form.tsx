"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { useStore } from "@/lib/store";
import type { Customer, CustomerStatus } from "@/lib/types";
import { isValidEmail, uid } from "@/lib/utils";

interface CustomerFormProps {
  open: boolean;
  onClose: () => void;
  customer?: Customer | null;
  onSaved?: (customer: Customer) => void;
}

type FormState = {
  name: string;
  company: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  status: CustomerStatus;
  source: string;
  tags: string;
};

function toFormState(c?: Customer | null): FormState {
  return {
    name: c?.name ?? "",
    company: c?.company ?? "",
    email: c?.email ?? "",
    phone: c?.phone ?? "",
    address: c?.address ?? "",
    city: c?.city ?? "",
    state: c?.state ?? "",
    zip: c?.zip ?? "",
    status: c?.status ?? "lead",
    source: c?.source ?? "",
    tags: c?.tags.join(", ") ?? "",
  };
}

export function CustomerForm({ open, onClose, customer, onSaved }: CustomerFormProps) {
  const { upsertCustomer } = useStore();
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>(toFormState(customer));
  const [error, setError] = useState<string | null>(null);

  // Reset the form whenever the dialog opens for a different customer.
  useEffect(() => {
    if (open) {
      setForm(toFormState(customer));
      setError(null);
    }
  }, [open, customer]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  function handleSave() {
    if (!form.name.trim()) {
      setError("Customer name is required.");
      return;
    }
    if (form.email && !isValidEmail(form.email)) {
      setError("Please enter a valid email address.");
      return;
    }

    const now = new Date().toISOString();
    const next: Customer = {
      id: customer?.id ?? uid("cust"),
      name: form.name.trim(),
      company: form.company.trim() || null,
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      address: form.address.trim() || null,
      city: form.city.trim() || null,
      state: form.state.trim() || null,
      zip: form.zip.trim() || null,
      status: form.status,
      source: form.source.trim() || null,
      tags: form.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      notes: customer?.notes ?? [],
      attachments: customer?.attachments ?? [],
      lastContactedAt: customer?.lastContactedAt ?? null,
      createdAt: customer?.createdAt ?? now,
    };

    upsertCustomer(next);
    toast({
      title: customer ? "Customer updated" : "Customer added",
      description: next.name,
      variant: "success",
    });
    onSaved?.(next);
    onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={customer ? "Edit customer" : "New customer"}
      description="Contact details and lead status."
      className="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" required>
            <Input
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="Jane Doe"
              autoFocus
            />
          </Field>
          <Field label="Company">
            <Input
              value={form.company}
              onChange={(e) => update("company", e.target.value)}
              placeholder="Acme Co."
            />
          </Field>
          <Field label="Email">
            <Input
              type="email"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              placeholder="jane@example.com"
            />
          </Field>
          <Field label="Phone">
            <Input
              value={form.phone}
              onChange={(e) => update("phone", e.target.value)}
              placeholder="(555) 123-4567"
            />
          </Field>
        </div>

        <Field label="Street address">
          <Input
            value={form.address}
            onChange={(e) => update("address", e.target.value)}
            placeholder="123 Main St"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="City">
            <Input value={form.city} onChange={(e) => update("city", e.target.value)} />
          </Field>
          <Field label="State">
            <Input value={form.state} onChange={(e) => update("state", e.target.value)} />
          </Field>
          <Field label="ZIP">
            <Input value={form.zip} onChange={(e) => update("zip", e.target.value)} />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Status">
            <Select
              value={form.status}
              onChange={(e) => update("status", e.target.value as CustomerStatus)}
            >
              <option value="lead">Lead</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </Field>
          <Field label="Source">
            <Input
              value={form.source}
              onChange={(e) => update("source", e.target.value)}
              placeholder="referral, google, repeat…"
            />
          </Field>
        </div>

        <Field label="Tags" hint="Comma separated">
          <Input
            value={form.tags}
            onChange={(e) => update("tags", e.target.value)}
            placeholder="repeat, premium, commercial"
          />
        </Field>

        {error ? (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={handleSave}>{customer ? "Save changes" : "Add customer"}</Button>
      </DialogFooter>
    </Dialog>
  );
}

function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <Label required={required}>{label}</Label>
        {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
      </div>
      {children}
    </div>
  );
}
