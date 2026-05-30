"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Pencil,
  Trash2,
  Globe,
  Lock,
  Copy,
  Images,
  ExternalLink,
} from "lucide-react";
import { useStore, customerName } from "@/lib/store";
import { SERVICE_TYPE_LABELS } from "@/lib/types";
import { DataReady } from "@/components/data-ready";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ProjectForm } from "@/components/gallery/project-form";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";

export default function ProjectDetailPage() {
  return (
    <DataReady fallback={<div className="h-96" />}>
      <ProjectDetail />
    </DataReady>
  );
}

function ProjectDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const { db, deleteProject, upsertProject } = useStore();

  const project = useMemo(
    () => db.projects.find((p) => p.id === params.id),
    [db.projects, params.id],
  );

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (!project) {
    return (
      <EmptyState
        icon={Images}
        title="Project not found"
        description="This project may have been deleted."
        action={
          <Link href="/gallery" className={buttonVariants({ variant: "outline" })}>
            <ArrowLeft className="h-4 w-4" /> Back to gallery
          </Link>
        }
      />
    );
  }

  const portalPath = `/portal/${project.shareToken}`;

  function copyShareLink() {
    const link =
      typeof window !== "undefined" ? `${window.location.origin}${portalPath}` : portalPath;
    navigator.clipboard?.writeText(link).then(
      () => toast({ title: "Share link copied", description: link, variant: "success" }),
      () => toast({ title: "Couldn't copy link", variant: "error" }),
    );
  }

  function togglePublic() {
    upsertProject({ ...project!, isPublic: !project!.isPublic });
    toast({
      title: project!.isPublic ? "Project set to private" : "Project is now public",
      variant: "success",
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/gallery"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Gallery
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={togglePublic}>
            {project.isPublic ? <Lock className="h-4 w-4" /> : <Globe className="h-4 w-4" />}
            {project.isPublic ? "Make private" : "Make public"}
          </Button>
          {project.isPublic ? (
            <>
              <Button variant="outline" size="sm" onClick={copyShareLink}>
                <Copy className="h-4 w-4" /> Copy link
              </Button>
              <Link
                href={portalPath}
                target="_blank"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <ExternalLink className="h-4 w-4" /> Preview
              </Link>
            </>
          ) : null}
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil className="h-4 w-4" /> Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{project.title}</h1>
        <Badge variant="outline">{SERVICE_TYPE_LABELS[project.serviceType]}</Badge>
        {project.isPublic ? (
          <Badge variant="success">
            <Globe className="h-3 w-3" /> Public
          </Badge>
        ) : (
          <Badge variant="secondary">
            <Lock className="h-3 w-3" /> Private
          </Badge>
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        {customerName(db, project.customerId)} ·{" "}
        {project.completedAt ? `Completed ${formatDate(project.completedAt)}` : "In progress"}
      </p>

      {project.description ? (
        <Card>
          <CardContent className="p-5">
            <p className="leading-relaxed text-foreground">{project.description}</p>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <PhotoColumn title="Before" photos={project.beforePhotos} />
        <PhotoColumn title="After" photos={project.afterPhotos} />
      </div>

      <ProjectForm open={editOpen} onClose={() => setEditOpen(false)} project={project} />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          deleteProject(project.id);
          toast({ title: "Project deleted", variant: "success" });
          router.push("/gallery");
        }}
        title={`Delete ${project.title}?`}
        description="This permanently removes the project and its photos."
        confirmLabel="Delete project"
      />
    </div>
  );
}

function PhotoColumn({
  title,
  photos,
}: {
  title: string;
  photos: { id: string; url: string; caption: string | null }[];
}) {
  return (
    <div className="space-y-3">
      <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">{title}</h2>
      {photos.length ? (
        <div className="grid grid-cols-2 gap-3">
          {photos.map((p) => (
            <div
              key={p.id}
              className="overflow-hidden rounded-xl border border-border bg-muted"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={p.caption ?? title} className="aspect-square w-full object-cover" />
            </div>
          ))}
        </div>
      ) : (
        <div className="flex aspect-video items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
          No {title.toLowerCase()} photos
        </div>
      )}
    </div>
  );
}
