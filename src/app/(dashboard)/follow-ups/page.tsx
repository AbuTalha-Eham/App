"use client";

import { useMemo, useState } from "react";
import {
  Sparkles,
  Plus,
  Send,
  Mail,
  Pencil,
  X,
  Clock,
  FileText,
  Star,
  RefreshCw,
  MessageCircle,
  type LucideIcon,
} from "lucide-react";
import { useStore, customerName } from "@/lib/store";
import type { FollowUp, FollowUpStatus, FollowUpType } from "@/lib/types";
import { suggestFollowUps, FOLLOWUP_LABELS, FOLLOWUP_DESCRIPTIONS } from "@/lib/follow-ups";
import { DataReady } from "@/components/data-ready";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { FollowUpForm } from "@/components/follow-ups/follow-up-form";
import { useToast } from "@/components/ui/toast";
import { formatRelative } from "@/lib/utils";

const TYPE_ICONS: Record<FollowUpType, LucideIcon> = {
  estimate_reminder: FileText,
  review_request: Star,
  re_engagement: RefreshCw,
  check_in: MessageCircle,
};

export default function FollowUpsPage() {
  return (
    <DataReady>
      <FollowUpsContent />
    </DataReady>
  );
}

function FollowUpsContent() {
  const { db, upsertFollowUp, updateFollowUp, markContacted } = useStore();
  const { toast } = useToast();
  const [tab, setTab] = useState<FollowUpStatus>("scheduled");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<FollowUp | null>(null);

  const counts = useMemo(() => {
    const c = { scheduled: 0, sent: 0, dismissed: 0, completed: 0 };
    for (const f of db.followUps) c[f.status] += 1;
    return c;
  }, [db.followUps]);

  const byType = useMemo(() => {
    const c: Record<FollowUpType, number> = {
      estimate_reminder: 0,
      review_request: 0,
      re_engagement: 0,
      check_in: 0,
    };
    for (const f of db.followUps) if (f.status === "scheduled") c[f.type] += 1;
    return c;
  }, [db.followUps]);

  const list = useMemo(
    () =>
      db.followUps
        .filter((f) => f.status === tab)
        .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()),
    [db.followUps, tab],
  );

  function runAutomations() {
    const suggestions = suggestFollowUps(db);
    if (suggestions.length === 0) {
      toast({
        title: "You're all caught up",
        description: "No new follow-ups needed right now.",
        variant: "default",
      });
      return;
    }
    suggestions.forEach((f) => upsertFollowUp(f));
    toast({
      title: `${suggestions.length} follow-up${suggestions.length > 1 ? "s" : ""} drafted`,
      description: "Review and send them below.",
      variant: "success",
    });
    setTab("scheduled");
  }

  function send(f: FollowUp) {
    const customer = db.customers.find((c) => c.id === f.customerId);
    if (f.channel === "email" && customer?.email) {
      window.location.href = `mailto:${customer.email}?subject=${encodeURIComponent(
        f.subject,
      )}&body=${encodeURIComponent(f.message)}`;
    }
    updateFollowUp(f.id, { status: "sent", sentAt: new Date().toISOString() });
    markContacted(f.customerId);
    toast({ title: "Follow-up sent", description: customer?.name, variant: "success" });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Follow-Ups"
        description="Automated reminders, review requests, and re-engagement campaigns."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus className="h-4 w-4" /> New
            </Button>
            <Button onClick={runAutomations}>
              <Sparkles className="h-4 w-4" /> Run automations
            </Button>
          </div>
        }
      />

      {/* Automation type cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(FOLLOWUP_LABELS) as FollowUpType[]).map((t) => {
          const Icon = TYPE_ICONS[t];
          return (
            <Card key={t} className="p-4">
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                {byType[t] > 0 ? <Badge>{byType[t]} due</Badge> : null}
              </div>
              <p className="mt-3 text-sm font-semibold text-foreground">{FOLLOWUP_LABELS[t]}</p>
              <p className="mt-1 text-xs text-muted-foreground">{FOLLOWUP_DESCRIPTIONS[t]}</p>
            </Card>
          );
        })}
      </div>

      <Tabs
        value={tab}
        onChange={(v) => setTab(v as FollowUpStatus)}
        items={[
          { value: "scheduled", label: "Scheduled", count: counts.scheduled },
          { value: "sent", label: "Sent", count: counts.sent },
          { value: "dismissed", label: "Dismissed", count: counts.dismissed },
        ]}
      />

      {list.length === 0 ? (
        <EmptyState
          icon={Send}
          title={tab === "scheduled" ? "No follow-ups scheduled" : `Nothing ${tab}`}
          description={
            tab === "scheduled"
              ? "Run automations to let OpsPilot draft follow-ups from your data."
              : undefined
          }
          action={
            tab === "scheduled" ? (
              <Button onClick={runAutomations}>
                <Sparkles className="h-4 w-4" /> Run automations
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {list.map((f) => {
            const Icon = TYPE_ICONS[f.type];
            return (
              <Card key={f.id}>
                <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-foreground">{f.subject}</p>
                      <Badge variant="secondary">{FOLLOWUP_LABELS[f.type]}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {customerName(db, f.customerId)} ·{" "}
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {f.sentAt ? `sent ${formatRelative(f.sentAt)}` : `due ${formatRelative(f.dueDate)}`}
                      </span>
                    </p>
                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{f.message}</p>
                  </div>
                  {f.status === "scheduled" ? (
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Button size="sm" onClick={() => send(f)}>
                        <Mail className="h-4 w-4" /> Send
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => { setEditing(f); setFormOpen(true); }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          updateFollowUp(f.id, { status: "dismissed" });
                          toast({ title: "Follow-up dismissed", variant: "default" });
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : f.status === "dismissed" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateFollowUp(f.id, { status: "scheduled" })}
                    >
                      Restore
                    </Button>
                  ) : (
                    <Badge variant="success" className="shrink-0">
                      Sent
                    </Badge>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <FollowUpForm open={formOpen} onClose={() => setFormOpen(false)} followUp={editing} />
    </div>
  );
}
