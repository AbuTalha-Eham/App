"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { useStore } from "@/lib/store";
import type { Job, JobStatus, ServiceType } from "@/lib/types";
import { JOB_STATUS_LABELS, SERVICE_TYPE_LABELS } from "@/lib/types";
import { cn, uid } from "@/lib/utils";
import { Trash2 } from "lucide-react";

interface JobFormProps {
  open: boolean;
  onClose: () => void;
  job?: Job | null;
  defaultDate?: Date | null;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}
function dateInputValue(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function timeInputValue(d: Date) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function JobForm({ open, onClose, job, defaultDate }: JobFormProps) {
  const { db, upsertJob, deleteJob } = useStore();
  const { toast } = useToast();

  const [title, setTitle] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [serviceType, setServiceType] = useState<ServiceType>("painting");
  const [status, setStatus] = useState<JobStatus>("scheduled");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("13:00");
  const [crewIds, setCrewIds] = useState<string[]>([]);
  const [value, setValue] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (job) {
      const start = new Date(job.start);
      const end = new Date(job.end);
      setTitle(job.title);
      setCustomerId(job.customerId);
      setServiceType(job.serviceType);
      setStatus(job.status);
      setDate(dateInputValue(start));
      setStartTime(timeInputValue(start));
      setEndTime(timeInputValue(end));
      setCrewIds(job.crewIds);
      setValue(job.value ? String(job.value) : "");
      setAddress(job.address ?? "");
      setNotes(job.notes ?? "");
    } else {
      const base = defaultDate ?? new Date();
      setTitle("");
      setCustomerId(db.customers[0]?.id ?? "");
      setServiceType(db.settings.primaryService);
      setStatus("scheduled");
      setDate(dateInputValue(base));
      setStartTime("09:00");
      setEndTime("13:00");
      setCrewIds([]);
      setValue("");
      setAddress("");
      setNotes("");
    }
  }, [open, job, defaultDate, db.customers, db.settings.primaryService]);

  function toggleCrew(id: string) {
    setCrewIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  }

  function handleSave() {
    if (!title.trim()) {
      setError("Add a job title.");
      return;
    }
    if (!customerId) {
      setError("Select a customer.");
      return;
    }
    if (!date) {
      setError("Pick a date.");
      return;
    }
    const start = new Date(`${date}T${startTime || "09:00"}`);
    let end = new Date(`${date}T${endTime || "13:00"}`);
    if (end <= start) {
      // Ensure end is after start (default to +2h).
      end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
    }

    const next: Job = {
      id: job?.id ?? uid("job"),
      customerId,
      title: title.trim(),
      serviceType,
      status,
      start: start.toISOString(),
      end: end.toISOString(),
      crewIds,
      address: address.trim() || null,
      value: value ? Math.max(0, Number(value) || 0) : 0,
      notes: notes.trim() || null,
      estimateId: job?.estimateId ?? null,
      createdAt: job?.createdAt ?? new Date().toISOString(),
    };
    upsertJob(next);
    toast({
      title: job ? "Job updated" : "Job scheduled",
      description: next.title,
      variant: "success",
    });
    onClose();
  }

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        title={job ? "Edit job" : "Schedule job"}
        className="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label required>Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Exterior repaint"
              autoFocus
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label required>Customer</Label>
              <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                {db.customers.length === 0 ? <option value="">No customers</option> : null}
                {db.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Service type</Label>
              <Select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value as ServiceType)}
              >
                {(Object.keys(SERVICE_TYPE_LABELS) as ServiceType[]).map((s) => (
                  <option key={s} value={s}>
                    {SERVICE_TYPE_LABELS[s]}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label required>Date</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Start</Label>
              <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>End</Label>
              <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onChange={(e) => setStatus(e.target.value as JobStatus)}>
                {(Object.keys(JOB_STATUS_LABELS) as JobStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {JOB_STATUS_LABELS[s]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Job value ($)</Label>
              <Input
                type="number"
                min={0}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Crew</Label>
            <div className="flex flex-wrap gap-2">
              {db.crew.map((member) => {
                const selected = crewIds.includes(member.id);
                return (
                  <button
                    type="button"
                    key={member.id}
                    onClick={() => toggleCrew(member.id)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors",
                      selected
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:bg-accent",
                    )}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: member.color }}
                    />
                    {member.name}
                  </button>
                );
              })}
              {db.crew.length === 0 ? (
                <p className="text-sm text-muted-foreground">No crew members configured.</p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Address</Label>
            <Input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Job site address"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Crew instructions, gate codes, etc."
            />
          </div>

          {error ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </div>

        <DialogFooter className="sm:justify-between">
          {job ? (
            <Button
              variant="ghost"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="h-4 w-4" /> Delete
            </Button>
          ) : (
            <span className="hidden sm:block" />
          )}
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSave}>{job ? "Save changes" : "Schedule job"}</Button>
          </div>
        </DialogFooter>
      </Dialog>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          if (job) {
            deleteJob(job.id);
            toast({ title: "Job deleted", variant: "success" });
            onClose();
          }
        }}
        title="Delete this job?"
        description="This removes the job from your schedule."
        confirmLabel="Delete job"
      />
    </>
  );
}
