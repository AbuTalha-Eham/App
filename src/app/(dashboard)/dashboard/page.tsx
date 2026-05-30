"use client";

import Link from "next/link";
import {
  DollarSign,
  Wallet,
  TrendingUp,
  Users,
  CalendarClock,
  Send,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { useStore, customerName } from "@/lib/store";
import { computeMetrics, upcomingJobs } from "@/lib/analytics";
import { JOB_STATUS_LABELS, type JobStatus } from "@/lib/types";
import { DataReady } from "@/components/data-ready";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  formatCompactCurrency,
  formatCurrency,
  formatDateTime,
  formatRelative,
} from "@/lib/utils";

const STATUS_COLORS: Record<JobStatus, string> = {
  scheduled: "bg-blue-500",
  in_progress: "bg-amber-500",
  completed: "bg-emerald-500",
  on_hold: "bg-slate-400",
  cancelled: "bg-rose-500",
};

export default function DashboardPage() {
  return (
    <DataReady>
      <DashboardContent />
    </DataReady>
  );
}

function DashboardContent() {
  const { db } = useStore();
  const metrics = computeMetrics(db);
  const jobs = upcomingJobs(db, 14);

  const dueFollowUps = db.followUps
    .filter((f) => f.status === "scheduled")
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 5);

  const totalJobs = Object.values(metrics.jobsByStatus).reduce((a, b) => a + b, 0);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting}, ${db.settings.ownerName.split(" ")[0]}`}
        description="Here's how your business is doing today."
        actions={
          <Link href="/assistant" className={buttonVariants({ variant: "default" })}>
            <Sparkles className="h-4 w-4" />
            Ask the AI
          </Link>
        }
      />

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Revenue this month"
          value={formatCurrency(metrics.revenueThisMonth)}
          icon={DollarSign}
          changePct={metrics.revenueChangePct}
          hint="vs last month"
        />
        <StatCard
          label="Outstanding"
          value={formatCurrency(metrics.outstanding)}
          icon={Wallet}
          hint={`${db.invoices.length} invoices`}
        />
        <StatCard
          label="Conversion rate"
          value={`${metrics.conversionRate}%`}
          icon={TrendingUp}
          hint={`${metrics.acceptedCount}/${metrics.sentEstimateCount} estimates won`}
        />
        <StatCard
          label="Customers"
          value={String(metrics.activeCustomers)}
          icon={Users}
          hint={`${metrics.leads} active leads`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Revenue chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Revenue</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Collected payments, last 6 months
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-semibold text-foreground">
                {formatCompactCurrency(
                  metrics.monthlySeries.reduce((a, b) => a + b.value, 0),
                )}
              </p>
              <p className="text-xs text-muted-foreground">Open pipeline {formatCompactCurrency(metrics.pipelineValue)}</p>
            </div>
          </CardHeader>
          <CardContent>
            <RevenueChart data={metrics.monthlySeries} />
          </CardContent>
        </Card>

        {/* Job status overview */}
        <Card>
          <CardHeader>
            <CardTitle>Job status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
              {(Object.keys(metrics.jobsByStatus) as JobStatus[]).map((status) => {
                const count = metrics.jobsByStatus[status];
                if (!count) return null;
                const widthPct = totalJobs ? (count / totalJobs) * 100 : 0;
                return (
                  <div
                    key={status}
                    className={STATUS_COLORS[status]}
                    style={{ width: `${widthPct}%` }}
                    title={`${JOB_STATUS_LABELS[status]}: ${count}`}
                  />
                );
              })}
            </div>
            <ul className="space-y-2.5">
              {(Object.keys(metrics.jobsByStatus) as JobStatus[]).map((status) => (
                <li key={status} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <span className={`h-2.5 w-2.5 rounded-full ${STATUS_COLORS[status]}`} />
                    {JOB_STATUS_LABELS[status]}
                  </span>
                  <span className="font-medium text-foreground">
                    {metrics.jobsByStatus[status]}
                  </span>
                </li>
              ))}
            </ul>
            <Link
              href="/schedule"
              className={buttonVariants({ variant: "outline", size: "sm", className: "w-full" })}
            >
              <CalendarClock className="h-4 w-4" />
              View schedule
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upcoming jobs */}
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle>Upcoming jobs</CardTitle>
            <Link
              href="/schedule"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {jobs.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title="Nothing scheduled"
                description="Jobs in the next two weeks will appear here."
              />
            ) : (
              <ul className="divide-y divide-border">
                {jobs.slice(0, 6).map((job) => (
                  <li key={job.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{job.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {customerName(db, job.customerId)} · {formatDateTime(job.start)}
                      </p>
                    </div>
                    <StatusBadge kind="job" status={job.status} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* AI follow-ups due */}
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle>AI follow-ups due</CardTitle>
            <Link
              href="/follow-ups"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {dueFollowUps.length === 0 ? (
              <EmptyState
                icon={Send}
                title="You're all caught up"
                description="Scheduled customer follow-ups will appear here."
              />
            ) : (
              <ul className="divide-y divide-border">
                {dueFollowUps.map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{f.subject}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {customerName(db, f.customerId)} · due {formatRelative(f.dueDate)}
                      </p>
                    </div>
                    <StatusBadge kind="followup" status={f.status} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
