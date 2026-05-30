"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import type { Invoice, PaymentMethod } from "@/lib/types";
import { invoiceBalance } from "@/lib/calc";
import { formatCurrency } from "@/lib/utils";

export function PaymentDialog({
  open,
  onClose,
  invoice,
}: {
  open: boolean;
  onClose: () => void;
  invoice: Invoice;
}) {
  const { addPayment } = useStore();
  const { toast } = useToast();
  const balance = invoiceBalance(invoice);

  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("card");
  const [date, setDate] = useState("");
  const [reference, setReference] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setAmount(balance ? String(balance) : "");
      setMethod("card");
      setDate(new Date().toISOString().slice(0, 10));
      setReference("");
      setError(null);
    }
  }, [open, balance]);

  function handleSave() {
    const value = Number(amount);
    if (!value || value <= 0) {
      setError("Enter a payment amount greater than zero.");
      return;
    }
    addPayment(invoice.id, {
      amount: Math.round(value * 100) / 100,
      method,
      date: date ? new Date(date).toISOString() : new Date().toISOString(),
      reference: reference.trim() || null,
    });
    toast({
      title: "Payment recorded",
      description: formatCurrency(value),
      variant: "success",
    });
    onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Record payment"
      description={`Outstanding balance: ${formatCurrency(balance)}`}
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label required>Amount</Label>
          <Input
            type="number"
            min={0}
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            autoFocus
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Method</Label>
            <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
              <option value="card">Card</option>
              <option value="cash">Cash</option>
              <option value="check">Check</option>
              <option value="ach">ACH / Bank transfer</option>
              <option value="other">Other</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>Reference</Label>
          <Input
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="Check #, transaction id, etc."
          />
        </div>
        {error ? (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>
        ) : null}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={handleSave}>Record payment</Button>
      </DialogFooter>
    </Dialog>
  );
}
