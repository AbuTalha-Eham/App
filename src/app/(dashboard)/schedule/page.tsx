"use client";

import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  MapPin,
} from "lucide-react";
import { useStore, customerName } from "@/lib/store";
import type { Job, JobStatus } from "@/lib/types";
import { DataReady } from "@/components/data-ready";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { JobForm } from "@/components/schedule/job-form";
import { cn } from "@/lib/utils";

const STATUS_BAR: Record<JobStatus, string> = {
  scheduled: "bg-blue-500",
  in_progress: "bg-amber-500",
  completed: "bg-emerald-500",
  on_hold: "bg-slate-400",
  cancelled: "bg-rose-500",
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function startOfWeek(d: Date): Date {
  const date = new Date(d);
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - date.getDay());
  return date;
}
function addDays(d: Date, days: number): Date {
  const date = new Date(d);
  date.setDate(date.getDate() + days);
  return date;
}
function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export default function SchedulePage() {
  return (
    <DataReady>
      <ScheduleContent />
    </DataReady>
  );
}

function ScheduleContent() {
  const { db, updateJob } = useStore();
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [formOpen, setFormOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [defaultDate, setDefaultDate] = useState<Date | null>(null);
  const [dragOverDay, setDragOverDay] = useState<number | null>(null);

  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  const jobsByDay = useMemo(() => {
    return days.map((day) =>
      db.jobs
        .filter((j) => sameDay(new Date(j.start), day))
        .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime()),
    );
  }, [days, db.jobs]);

  const weekLabel = `${weekStart.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })} – ${addDays(weekStart, 6).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })}`;

  function openNew(day?: Date) {
    setEditingJob(null);
    setDefaultDate(day ?? null);
    setFormOpen(true);
  }
  function openEdit(job: Job) {
    setEditingJob(job);
    setDefaultDate(null);
    setFormOpen(true);
  }

  function handleDrop(dayIndex: number, e: React.DragEvent) {
    e.preventDefault();
    setDragOverDay(null);
    const jobId = e.dataTransfer.getData("text/plain");
    const job = db.jobs.find((j) => j.id === jobId);
    if (!job) return;
    const target = days[dayIndex];
    const start = new Date(job.start);
    const end = new Date(job.end);
    const duration = end.getTime() - start.getTime();
    const newStart = new Date(target);
    newStart.setHours(start.getHours(), start.getMinutes(), 0, 0);
    const newEnd = new Date(newStart.getTime() + duration);
    if (sameDay(start, newStart)) return; // no change
    updateJob(job.id, { start: newStart.toISOString(), end: newEnd.toISOString() });
  }

  const today = new Date();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Schedule"
        description="Plan jobs, assign crews, and drag to reschedule."
        actions={
          <Button onClick={() => openNew()}>
            <Plus className="h-4 w-4" /> New job
          </Button>
        }
      />

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setWeekStart(addDays(weekStart, -7))}
            aria-label="Previous week"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setWeekStart(addDays(weekStart, 7))}
            aria-label="Next week"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setWeekStart(startOfWeek(new Date()))}>
            Today
          </Button>
          <span className="ml-2 text-sm font-medium text-foreground">{weekLabel}</span>
        </div>

        {/* Crew legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          {db.crew.map((c) => (
            <span key={c.id} className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />
              {c.name}
            </span>
          ))}
        </div>
      </div>

      {/* Calendar */}
      <div className="overflow-x-auto">
        <div className="grid min-w-[860px] grid-cols-7 gap-3">
          {days.map((day, i) => {
            const isToday = sameDay(day, today);
            return (
              <div
                key={i}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverDay(i);
                }}
                onDragLeave={() => setDragOverDay((prev) => (prev === i ? null : prev))}
                onDrop={(e) => handleDrop(i, e)}
                className={cn(
                  "flex min-h-[420px] flex-col rounded-xl border bg-card p-2 transition-colors",
                  dragOverDay === i ? "border-primary ring-2 ring-primary/30" : "border-border",
                )}
              >
                <div className="mb-2 flex items-center justify-between px-1">
                  <div>
                    <p className="text-xs font-medium uppercase text-muted-foreground">
                      {WEEKDAYS[day.getDay()]}
                    </p>
                    <p
                      className={cn(
                        "text-lg font-semibold",
                        isToday ? "text-primary" : "text-foreground",
                      )}
                    >
                      {day.getDate()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openNew(day)}
                    className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                    aria-label={`Add job on ${day.toDateString()}`}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex-1 space-y-2">
                  {jobsByDay[i].map((job) => (
                    <JobChip key={job.id} job={job} onClick={() => openEdit(job)} db={db} />
                  ))}
                  {jobsByDay[i].length === 0 ? (
                    <button
                      type="button"
                      onClick={() => openNew(day)}
                      className="flex h-16 w-full items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                    >
                      + Add job
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <JobForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        job={editingJob}
        defaultDate={defaultDate}
      />
    </div>
  );
}

function JobChip({
  job,
  onClick,
  db,
}: {
  job: Job;
  onClick: () => void;
  db: ReturnType<typeof useStore>["db"];
}) {
  const start = new Date(job.start);
  const crew = db.crew.filter((c) => job.crewIds.includes(c.id));
  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", job.id);
        e.dataTransfer.effectAllowed = "move";
      }}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      className="group cursor-grab overflow-hidden rounded-lg border border-border bg-background p-2.5 shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing"
    >
      <div className="flex items-start gap-2">
        <span className={cn("mt-0.5 h-full w-1 shrink-0 rounded-full", STATUS_BAR[job.status])} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{job.title}</p>
          <p className="truncate text-xs text-muted-foreground">
            {customerName(db, job.customerId)}
          </p>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" />
            {start.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
          </p>
          {job.address ? (
            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
              <MapPin className="h-3 w-3 shrink-0" />
              <span className="truncate">{job.address}</span>
            </p>
          ) : null}
          {crew.length ? (
            <div className="mt-1.5 flex -space-x-1">
              {crew.map((c) => (
                <span
                  key={c.id}
                  title={c.name}
                  className="h-4 w-4 rounded-full border-2 border-background"
                  style={{ backgroundColor: c.color }}
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
