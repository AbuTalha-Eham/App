"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Save, Send, Wand2 } from "lucide-react";
import { useStore, blankEstimate } from "@/lib/store";
import type { Estimate, LineItem, ServiceType } from "@/lib/types";
import { SERVICE_TYPE_LABELS } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LineItemsEditor } from "@/components/line-items-editor";
import { useToast } from "@/components/ui/toast";
import { uid } from "@/lib/utils";

export function EstimateEditor({
  mode,
  estimate: existing,
  defaultCustomerId,
  onDone,
}: {
  mode: "new" | "edit";
  estimate?: Estimate;
  defaultCustomerId?: string;
  onDone?: () => void;
}) {
  const router = useRouter();
  const { db, upsertEstimate } = useStore();
  const { toast } = useToast();

  const [draft, setDraft] = useState<Estimate>(() => {
    if (existing) return structuredClone(existing);
    const base = blankEstimate(db, defaultCustomerId ?? db.customers[0]?.id ?? "");
    return base;
  });

  const [jobDescription, setJobDescription] = useState("");
  const [squareFootage, setSquareFootage] = useState("");
  const [generating, setGenerating] = useState(false);
  const [aiSource, setAiSource] = useState<"openai" | "heuristic" | null>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof Estimate>(key: K, value: Estimate[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const hasCustomers = db.customers.length > 0;

  async function generate() {
    if (!jobDescription.trim()) {
      toast({
        title: "Describe the job first",
        description: "Tell the AI what the work involves.",
        variant: "warning",
      });
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/api/ai/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceType: draft.serviceType,
          jobDescription: jobDescription.trim(),
          customerName: db.customers.find((c) => c.id === draft.customerId)?.name,
          squareFootage: squareFootage ? Number(squareFootage) : undefined,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error ?? "Generation failed");
      }
      const data = (await res.json()) as {
        title: string;
        scopeOfWork: string;
        lineItems: { description: string; quantity: number; unitPrice: number }[];
        notes: string;
        source: "openai" | "heuristic";
      };
      const lineItems: LineItem[] = data.lineItems.map((li) => ({ id: uid("li"), ...li }));
      setDraft((d) => ({
        ...d,
        title: d.title || data.title,
        scopeOfWork: data.scopeOfWork,
        lineItems,
        notes: data.notes || d.notes,
      }));
      setAiSource(data.source);
      toast({
        title: "Estimate drafted",
        description:
          data.source === "openai"
            ? "Generated with OpenAI."
            : "Generated with the built-in estimator.",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Couldn't generate estimate",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setGenerating(false);
    }
  }

  function save(send: boolean) {
    if (!draft.customerId) {
      toast({ title: "Select a customer", variant: "warning" });
      return;
    }
    if (!draft.title.trim()) {
      toast({ title: "Add a title for the estimate", variant: "warning" });
      return;
    }
    if (draft.lineItems.length === 0) {
      toast({
        title: "Add at least one line item",
        description: "Use AI generation or add items manually.",
        variant: "warning",
      });
      return;
    }
    setSaving(true);
    const now = new Date().toISOString();
    const next: Estimate = {
      ...draft,
      title: draft.title.trim(),
      status: send ? "sent" : draft.status === "draft" ? "draft" : draft.status,
      sentAt: send ? now : draft.sentAt,
    };
    upsertEstimate(next);
    toast({
      title: send ? "Estimate sent" : mode === "new" ? "Estimate created" : "Estimate saved",
      description: send ? "Marked as sent and ready to email." : undefined,
      variant: "success",
    });
    setSaving(false);
    if (onDone) onDone();
    else router.push(`/estimates/${next.id}`);
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Basics */}
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label required>Customer</Label>
                  <Select
                    value={draft.customerId}
                    onChange={(e) => set("customerId", e.target.value)}
                    disabled={!hasCustomers}
                  >
                    {!hasCustomers ? <option value="">No customers — add one first</option> : null}
                    {db.customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {c.company ? ` (${c.company})` : ""}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Service type</Label>
                  <Select
                    value={draft.serviceType}
                    onChange={(e) => set("serviceType", e.target.value as ServiceType)}
                  >
                    {(Object.keys(SERVICE_TYPE_LABELS) as ServiceType[]).map((s) => (
                      <option key={s} value={s}>
                        {SERVICE_TYPE_LABELS[s]}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label required>Title</Label>
                <Input
                  value={draft.title}
                  onChange={(e) => set("title", e.target.value)}
                  placeholder="e.g. Exterior repaint — 2-story home"
                />
              </div>
            </CardContent>
          </Card>

          {/* AI generator */}
          <Card className="border-primary/30 bg-primary/[0.03]">
            <CardHeader className="flex-row items-center gap-2 space-y-0">
              <Sparkles className="h-5 w-5 text-primary" />
              <CardTitle>AI scope generator</CardTitle>
              {aiSource ? (
                <Badge variant={aiSource === "openai" ? "default" : "secondary"}>
                  {aiSource === "openai" ? "OpenAI" : "Built-in"}
                </Badge>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Describe the job</Label>
                <Textarea
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  rows={3}
                  placeholder="e.g. Remove a large dead oak leaning toward the house, grind the stump, and haul away debris."
                />
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="space-y-1.5 sm:w-44">
                  <Label>Approx. size (sq ft)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={squareFootage}
                    onChange={(e) => setSquareFootage(e.target.value)}
                    placeholder="Optional"
                  />
                </div>
                <Button type="button" onClick={generate} loading={generating} className="sm:ml-auto">
                  <Wand2 className="h-4 w-4" />
                  {generating ? "Generating…" : "Generate with AI"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Scope of work */}
          <Card>
            <CardHeader>
              <CardTitle>Scope of work</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                value={draft.scopeOfWork}
                onChange={(e) => set("scopeOfWork", e.target.value)}
                rows={5}
                placeholder="A professional description of the work to be performed…"
              />
            </CardContent>
          </Card>

          {/* Line items */}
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

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Options</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Valid until</Label>
                <Input
                  type="date"
                  value={draft.validUntil.slice(0, 10)}
                  onChange={(e) =>
                    set(
                      "validUntil",
                      e.target.value
                        ? new Date(e.target.value).toISOString()
                        : draft.validUntil,
                    )
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Internal notes</Label>
                <Textarea
                  value={draft.notes ?? ""}
                  onChange={(e) => set("notes", e.target.value || null)}
                  rows={3}
                  placeholder="Notes shown on the estimate (optional)"
                />
              </div>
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
    </div>
  );
}
