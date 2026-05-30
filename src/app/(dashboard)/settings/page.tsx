"use client";

import { useEffect, useState } from "react";
import { Check, CreditCard, Building2, Plug, AlertTriangle, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { PLANS, type PlanId } from "@/lib/plans";
import type { ServiceType } from "@/lib/types";
import { SERVICE_TYPE_LABELS } from "@/lib/types";
import { DataReady } from "@/components/data-ready";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { cn, formatCurrency } from "@/lib/utils";

interface Integrations {
  supabase: boolean;
  openai: boolean;
  stripe: boolean;
}

export default function SettingsPage() {
  return (
    <DataReady>
      <SettingsContent />
    </DataReady>
  );
}

function SettingsContent() {
  const { db, updateSettings, resetDemo } = useStore();
  const { toast } = useToast();
  const s = db.settings;

  const [businessName, setBusinessName] = useState(s.businessName);
  const [ownerName, setOwnerName] = useState(s.ownerName);
  const [email, setEmail] = useState(s.email);
  const [phone, setPhone] = useState(s.phone);
  const [primaryService, setPrimaryService] = useState<ServiceType>(s.primaryService);
  const [taxRate, setTaxRate] = useState(String(s.defaultTaxRate));

  const [integrations, setIntegrations] = useState<Integrations | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [upgrading, setUpgrading] = useState<PlanId | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setIntegrations(d.integrations))
      .catch(() => setIntegrations({ supabase: false, openai: false, stripe: false }));
  }, []);

  function saveProfile() {
    updateSettings({
      businessName: businessName.trim() || s.businessName,
      ownerName: ownerName.trim() || s.ownerName,
      email: email.trim(),
      phone: phone.trim(),
      primaryService,
      defaultTaxRate: Math.max(0, Number(taxRate) || 0),
    });
    toast({ title: "Settings saved", variant: "success" });
  }

  async function upgrade(plan: PlanId) {
    setUpgrading(plan);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, email }),
      });
      const data = await res.json();
      if (res.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      toast({
        title: data.demo ? "Billing is in demo mode" : "Couldn't start checkout",
        description:
          data.error ?? "Add Stripe keys and price IDs to enable live subscriptions.",
        variant: data.demo ? "default" : "error",
      });
    } catch {
      toast({ title: "Network error", variant: "error" });
    } finally {
      setUpgrading(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Manage your business profile, plan, and integrations." />

      {/* Business profile */}
      <Card>
        <CardHeader className="flex-row items-center gap-2 space-y-0">
          <Building2 className="h-5 w-5 text-muted-foreground" />
          <CardTitle>Business profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Business name</Label>
              <Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Owner name</Label>
              <Input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Primary service</Label>
              <Select
                value={primaryService}
                onChange={(e) => setPrimaryService(e.target.value as ServiceType)}
              >
                {(Object.keys(SERVICE_TYPE_LABELS) as ServiceType[]).map((t) => (
                  <option key={t} value={t}>
                    {SERVICE_TYPE_LABELS[t]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Default tax rate (%)</Label>
              <Input
                type="number"
                min={0}
                step="any"
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
              />
            </div>
          </div>
          <div>
            <Button onClick={saveProfile}>Save changes</Button>
          </div>
        </CardContent>
      </Card>

      {/* Billing */}
      <Card>
        <CardHeader className="flex-row items-center gap-2 space-y-0">
          <CreditCard className="h-5 w-5 text-muted-foreground" />
          <div>
            <CardTitle>Plan &amp; billing</CardTitle>
            <CardDescription>
              You&apos;re on the <span className="font-medium capitalize">{s.plan}</span> plan.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 lg:grid-cols-3">
            {PLANS.map((plan) => (
              <div
                key={plan.id}
                className={cn(
                  "flex flex-col rounded-xl border p-5",
                  plan.highlighted ? "border-primary shadow-sm" : "border-border",
                )}
              >
                {plan.highlighted ? (
                  <Badge className="mb-2 w-fit">
                    <Sparkles className="h-3 w-3" /> Most popular
                  </Badge>
                ) : null}
                <p className="font-semibold text-foreground">{plan.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
                <p className="mt-3 text-2xl font-bold text-foreground">
                  {formatCurrency(plan.priceMonthly, { cents: false })}
                  <span className="text-sm font-normal text-muted-foreground">/mo</span>
                </p>
                <ul className="mt-4 flex-1 space-y-2">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Button
                  className="mt-5"
                  variant={plan.highlighted ? "default" : "outline"}
                  loading={upgrading === plan.id}
                  onClick={() => upgrade(plan.id)}
                >
                  Choose {plan.name}
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Integrations */}
      <Card>
        <CardHeader className="flex-row items-center gap-2 space-y-0">
          <Plug className="h-5 w-5 text-muted-foreground" />
          <CardTitle>Integrations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <IntegrationRow
            name="Supabase"
            description="Authentication, Postgres database, and file storage."
            connected={integrations?.supabase}
          />
          <IntegrationRow
            name="OpenAI"
            description="Powers AI estimates and the business assistant."
            connected={integrations?.openai}
          />
          <IntegrationRow
            name="Stripe"
            description="Subscription billing and checkout."
            connected={integrations?.stripe}
          />
          <p className="pt-2 text-xs text-muted-foreground">
            Disconnected integrations run in demo mode. Add the matching environment variables
            and redeploy to enable them.
          </p>
        </CardContent>
      </Card>

      {/* Danger zone */}
      <Card className="border-destructive/30">
        <CardHeader className="flex-row items-center gap-2 space-y-0">
          <AlertTriangle className="h-5 w-5 text-destructive" />
          <CardTitle>Demo data</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Restore the sample customers, estimates, invoices, and projects. This clears your
            local changes.
          </p>
          <Button variant="outline" onClick={() => setResetOpen(true)}>
            Reset demo data
          </Button>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => {
          resetDemo();
          toast({ title: "Demo data reset", variant: "success" });
        }}
        title="Reset demo data?"
        description="All local changes will be replaced with the original sample data."
        confirmLabel="Reset data"
        variant="outline"
      />
    </div>
  );
}

function IntegrationRow({
  name,
  description,
  connected,
}: {
  name: string;
  description: string;
  connected: boolean | undefined;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border p-3">
      <div>
        <p className="text-sm font-medium text-foreground">{name}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {connected === undefined ? (
        <Badge variant="secondary">Checking…</Badge>
      ) : connected ? (
        <Badge variant="success">
          <Check className="h-3 w-3" /> Connected
        </Badge>
      ) : (
        <Badge variant="secondary">Demo mode</Badge>
      )}
    </div>
  );
}
