import type { Estimate, Invoice, LineItem } from "@/lib/types";
import { sum } from "@/lib/utils";

/** Subtotal for a set of line items. */
export function lineItemsSubtotal(items: LineItem[]): number {
  return round2(sum(items.map((i) => i.quantity * i.unitPrice)));
}

/** Round to 2 decimal places without floating point drift. */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export interface Totals {
  subtotal: number;
  taxAmount: number;
  total: number;
}

/** Compute subtotal, tax, and total for line items + a tax rate (percent). */
export function computeTotals(items: LineItem[], taxRatePct: number): Totals {
  const subtotal = lineItemsSubtotal(items);
  const taxAmount = round2(subtotal * (taxRatePct / 100));
  const total = round2(subtotal + taxAmount);
  return { subtotal, taxAmount, total };
}

export function estimateTotals(estimate: Estimate): Totals {
  return computeTotals(estimate.lineItems, estimate.taxRate);
}

export function invoiceTotals(invoice: Invoice): Totals {
  return computeTotals(invoice.lineItems, invoice.taxRate);
}

/** Amount already paid on an invoice. */
export function invoicePaid(invoice: Invoice): number {
  return round2(sum(invoice.payments.map((p) => p.amount)));
}

/** Outstanding balance on an invoice (never negative). */
export function invoiceBalance(invoice: Invoice): number {
  const { total } = invoiceTotals(invoice);
  return round2(Math.max(0, total - invoicePaid(invoice)));
}

/**
 * Derive the *effective* status of an invoice from its payments and due date.
 * The stored status is a hint; this is the source of truth for display.
 */
export function effectiveInvoiceStatus(invoice: Invoice): Invoice["status"] {
  if (invoice.status === "void" || invoice.status === "draft") {
    return invoice.status;
  }
  const balance = invoiceBalance(invoice);
  const paid = invoicePaid(invoice);
  if (balance <= 0 && invoiceTotals(invoice).total > 0) return "paid";
  const overdue = new Date(invoice.dueDate).getTime() < Date.now();
  if (balance > 0 && overdue) return "overdue";
  if (paid > 0 && balance > 0) return "partial";
  return invoice.status;
}
