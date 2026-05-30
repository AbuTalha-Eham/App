import type { Customer, LineItem, OrgSettings } from "@/lib/types";
import { computeTotals } from "@/lib/calc";
import { formatCurrency, round2Display } from "@/lib/utils";

export function DocumentView({
  kind,
  docNumber,
  settings,
  customer,
  title,
  scopeOfWork,
  lineItems,
  taxRate,
  notes,
  meta,
  extra,
}: {
  kind: "ESTIMATE" | "INVOICE";
  docNumber: string;
  settings: OrgSettings;
  customer: Customer | undefined;
  title: string;
  scopeOfWork?: string;
  lineItems: LineItem[];
  taxRate: number;
  notes?: string | null;
  meta: { label: string; value: string }[];
  extra?: React.ReactNode;
}) {
  const totals = computeTotals(lineItems, taxRate);
  const addressParts = customer
    ? [customer.address, [customer.city, customer.state, customer.zip].filter(Boolean).join(", ")]
        .filter(Boolean)
    : [];

  return (
    <div className="text-sm text-foreground">
      {/* Header */}
      <div className="flex flex-col justify-between gap-6 border-b border-border pb-6 sm:flex-row">
        <div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 text-base font-bold text-white">
            {settings.businessName.charAt(0)}
          </div>
          <h2 className="mt-3 text-lg font-semibold">{settings.businessName}</h2>
          <p className="text-muted-foreground">{settings.email}</p>
          <p className="text-muted-foreground">{settings.phone}</p>
        </div>
        <div className="sm:text-right">
          <p className="text-2xl font-bold tracking-tight">{kind}</p>
          <p className="font-mono text-muted-foreground">{docNumber}</p>
          <div className="mt-3 space-y-0.5">
            {meta.map((m) => (
              <p key={m.label} className="text-muted-foreground">
                <span className="font-medium text-foreground">{m.label}:</span> {m.value}
              </p>
            ))}
          </div>
        </div>
      </div>

      {/* Bill to */}
      <div className="grid gap-6 py-6 sm:grid-cols-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {kind === "INVOICE" ? "Bill to" : "Prepared for"}
          </p>
          <p className="mt-1 font-medium">{customer?.name ?? "—"}</p>
          {customer?.company ? <p className="text-muted-foreground">{customer.company}</p> : null}
          {addressParts.map((line, i) => (
            <p key={i} className="text-muted-foreground">
              {line}
            </p>
          ))}
          {customer?.email ? <p className="text-muted-foreground">{customer.email}</p> : null}
        </div>
        <div className="sm:text-right">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Project
          </p>
          <p className="mt-1 font-medium">{title || "—"}</p>
        </div>
      </div>

      {/* Scope */}
      {scopeOfWork ? (
        <div className="border-t border-border py-6">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Scope of work
          </p>
          <p className="mt-2 whitespace-pre-line leading-relaxed text-foreground">
            {scopeOfWork}
          </p>
        </div>
      ) : null}

      {/* Line items */}
      <div className="border-t border-border pt-4">
        <table className="w-full">
          <thead>
            <tr className="text-xs uppercase tracking-wide text-muted-foreground">
              <th className="py-2 text-left font-medium">Description</th>
              <th className="py-2 text-right font-medium">Qty</th>
              <th className="py-2 text-right font-medium">Unit</th>
              <th className="py-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {lineItems.map((li) => (
              <tr key={li.id} className="border-t border-border/60">
                <td className="py-2.5 pr-2">{li.description || "—"}</td>
                <td className="py-2.5 text-right tabular-nums">{round2Display(li.quantity)}</td>
                <td className="py-2.5 text-right tabular-nums">{formatCurrency(li.unitPrice)}</td>
                <td className="py-2.5 text-right font-medium tabular-nums">
                  {formatCurrency(li.quantity * li.unitPrice)}
                </td>
              </tr>
            ))}
            {lineItems.length === 0 ? (
              <tr className="border-t border-border/60">
                <td colSpan={4} className="py-6 text-center text-muted-foreground">
                  No line items.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {/* Totals */}
      <div className="mt-4 flex justify-end">
        <div className="w-full max-w-xs space-y-1.5 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>Subtotal</span>
            <span className="tabular-nums text-foreground">{formatCurrency(totals.subtotal)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Tax ({round2Display(taxRate)}%)</span>
            <span className="tabular-nums text-foreground">{formatCurrency(totals.taxAmount)}</span>
          </div>
          <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{formatCurrency(totals.total)}</span>
          </div>
        </div>
      </div>

      {extra}

      {notes ? (
        <div className="mt-6 border-t border-border pt-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Notes
          </p>
          <p className="mt-1 whitespace-pre-line text-muted-foreground">{notes}</p>
        </div>
      ) : null}

      <p className="mt-8 text-center text-xs text-muted-foreground">
        Thank you for your business · {settings.businessName}
      </p>
    </div>
  );
}
