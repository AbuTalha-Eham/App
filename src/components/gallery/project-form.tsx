"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PhotoInput } from "@/components/gallery/photo-input";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import type { Project, ProjectPhoto, ServiceType } from "@/lib/types";
import { SERVICE_TYPE_LABELS } from "@/lib/types";
import { uid } from "@/lib/utils";

export function ProjectForm({
  open,
  onClose,
  project,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  project?: Project | null;
  onSaved?: (project: Project) => void;
}) {
  const { db, upsertProject } = useStore();
  const { toast } = useToast();

  const [title, setTitle] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [serviceType, setServiceType] = useState<ServiceType>("painting");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [completed, setCompleted] = useState(true);
  const [beforePhotos, setBeforePhotos] = useState<ProjectPhoto[]>([]);
  const [afterPhotos, setAfterPhotos] = useState<ProjectPhoto[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (project) {
      setTitle(project.title);
      setCustomerId(project.customerId);
      setServiceType(project.serviceType);
      setDescription(project.description ?? "");
      setIsPublic(project.isPublic);
      setCompleted(Boolean(project.completedAt));
      setBeforePhotos(project.beforePhotos);
      setAfterPhotos(project.afterPhotos);
    } else {
      setTitle("");
      setCustomerId(db.customers[0]?.id ?? "");
      setServiceType(db.settings.primaryService);
      setDescription("");
      setIsPublic(false);
      setCompleted(true);
      setBeforePhotos([]);
      setAfterPhotos([]);
    }
  }, [open, project, db.customers, db.settings.primaryService]);

  function handleSave() {
    if (!title.trim()) {
      setError("Add a project title.");
      return;
    }
    if (!customerId) {
      setError("Select a customer.");
      return;
    }
    const next: Project = {
      id: project?.id ?? uid("proj"),
      customerId,
      title: title.trim(),
      description: description.trim() || null,
      serviceType,
      beforePhotos,
      afterPhotos,
      isPublic,
      shareToken: project?.shareToken ?? `${uid("share")}`.replace("share_", "p-"),
      completedAt: completed ? project?.completedAt ?? new Date().toISOString() : null,
      createdAt: project?.createdAt ?? new Date().toISOString(),
    };
    upsertProject(next);
    toast({ title: project ? "Project updated" : "Project added", variant: "success" });
    onSaved?.(next);
    onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={project ? "Edit project" : "New project"}
      description="Showcase before & after work for your portfolio and customer portal."
      className="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label required>Title</Label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Heritage Home Exterior"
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

        <div className="space-y-1.5">
          <Label>Description</Label>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Tell the story of this project…"
          />
        </div>

        <PhotoInput label="Before photos" photos={beforePhotos} onChange={setBeforePhotos} />
        <PhotoInput label="After photos" photos={afterPhotos} onChange={setAfterPhotos} />

        <div className="flex flex-col gap-3 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={completed}
              onChange={(e) => setCompleted(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-[hsl(var(--primary))]"
            />
            Mark as completed
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-[hsl(var(--primary))]"
            />
            Share on customer portal (public link)
          </label>
        </div>

        {error ? (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>
        ) : null}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={handleSave}>{project ? "Save changes" : "Add project"}</Button>
      </DialogFooter>
    </Dialog>
  );
}
