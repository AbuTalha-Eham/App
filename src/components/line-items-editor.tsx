"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { LineItem } from "@/lib/types";
import { formatCurrency, uid } from "@/lib/utils";
import { lineItemsSubtotal, round2 } from "@/lib/calc";

export function LineItemsEditor({
  items,
  taxRate,
  onChange,
  onTaxRateChange,
}: {
  items: LineItem[];
  taxRate: number;
  onChange: (items: LineItem[]) => void;
  onTaxRateChange: (rate: number) => void;
}) {
  const subtotal = lineItemsSubtotal(items);
  const taxAmount = round2(subtotal * (taxRate / 100));
  const total = round2(subtotal + taxAmount);

  function update(id: string, patch: Partial<LineItem>) {
    onChange(items.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }
  function remove(id: string) {
    onChange(items.filter((it) => it.id !== id));
  }
  function add() {
    onChange([...items, { id: uid("li"), description: "", quantity: 1, unitPrice: 0 }]);
  }

  return (
    <div className="space-y-3">
      {/* Header (desktop) */}
      <div className="hidden grid-cols-12 gap-2 px-1 text-xs font-medium uppercase tracking-wide text-muted-foreground sm:grid">
        <span className="col-span-6">Description</span>
        <span className="col-span-2 text-right">Qty</span>
        <span className="col-span-2 text-right">Unit price</span>
        <span className="col-span-2 text-right">Amount</span>
      </div>

      <div className="space-y-2">
        {items.map((item) => (
          <div
            key={item.id}
            className="grid grid-cols-12 items-center gap-2 rounded-lg border border-border p-2 sm:border-0 sm:p-0"
          >
            <div className="col-span-12 sm:col-span-6">
              <Input
                value={item.description}
                onChange={(e) => update(item.id, { description: e.target.value })}
                placeholder="Describe the work or material"
              />
            </div>
            <div className="col-span-4 sm:col-span-2">
              <Input
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                value={item.quantity}
                onChange={(e) =>
                  update(item.id, { quantity: Math.max(0, Number(e.target.value) || 0) })
                }
                className="text-right"
                aria-label="Quantity"
              />
            </div>
            <div className="col-span-5 sm:col-span-2">
              <Input
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                value={item.unitPrice}
                onChange={(e) =>
                  update(item.id, { unitPrice: Math.max(0, Number(e.target.value) || 0) })
                }
                className="text-right"
                aria-label="Unit price"
              />
            </div>
            <div className="col-span-2 hidden text-right text-sm font-medium text-foreground sm:block sm:col-span-1">
              {formatCurrency(round2(item.quantity * item.unitPrice))}
            </div>
            <div className="col-span-3 flex justify-end sm:col-span-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-9 w-9 text-muted-foreground hover:text-destructive"
                onClick={() => remove(item.id)}
                aria-label="Remove line item"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Button type="button" variant="outline" size="sm" onClick={add}>
        <Plus className="h-4 w-4" /> Add line item
      </Button>

      {/* Totals */}
      <div className="ml-auto max-w-xs space-y-2 border-t border-border pt-4 text-sm">
        <div className="flex justify-between text-muted-foreground">
          <span>Subtotal</span>
          <span className="font-medium text-foreground">{formatCurrency(subtotal)}</span>
        </div>
        <div className="flex items-center justify-between text-muted-foreground">
          <span className="flex items-center gap-2">
            Tax
            <Input
              type="number"
              min={0}
              step="any"
              value={taxRate}
              onChange={(e) => onTaxRateChange(Math.max(0, Number(e.target.value) || 0))}
              className="h-7 w-16 text-right text-xs"
              aria-label="Tax rate percent"
            />
            %
          </span>
          <span className="font-medium text-foreground">{formatCurrency(taxAmount)}</span>
        </div>
        <div className="flex justify-between border-t border-border pt-2 text-base">
          <span className="font-semibold text-foreground">Total</span>
          <span className="font-semibold text-foreground">{formatCurrency(total)}</span>
        </div>
      </div>
    </div>
  );
}
