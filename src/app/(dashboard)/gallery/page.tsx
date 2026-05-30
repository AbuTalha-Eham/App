"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Images, Globe, Lock } from "lucide-react";
import { useStore, customerName } from "@/lib/store";
import { SERVICE_TYPE_LABELS } from "@/lib/types";
import { DataReady } from "@/components/data-ready";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ProjectForm } from "@/components/gallery/project-form";
import { formatDate } from "@/lib/utils";

export default function GalleryPage() {
  return (
    <DataReady>
      <GalleryContent />
    </DataReady>
  );
}

function GalleryContent() {
  const router = useRouter();
  const { db } = useStore();
  const [formOpen, setFormOpen] = useState(false);

  const projects = [...db.projects].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Project Gallery"
        description="Document your work with before & after photos and share it with customers."
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="h-4 w-4" /> New project
          </Button>
        }
      />

      {projects.length === 0 ? (
        <EmptyState
          icon={Images}
          title="No projects yet"
          description="Add a project to start building your portfolio."
          action={
            <Button onClick={() => setFormOpen(true)}>
              <Plus className="h-4 w-4" /> New project
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => {
            const cover = p.afterPhotos[0]?.url ?? p.beforePhotos[0]?.url;
            return (
              <Card
                key={p.id}
                className="group cursor-pointer overflow-hidden transition-shadow hover:shadow-md"
                onClick={() => router.push(`/gallery/${p.id}`)}
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cover}
                      alt={p.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-muted-foreground">
                      <Images className="h-8 w-8" />
                    </div>
                  )}
                  <div className="absolute right-2 top-2">
                    {p.isPublic ? (
                      <Badge variant="success" className="bg-emerald-600 text-white">
                        <Globe className="h-3 w-3" /> Public
                      </Badge>
                    ) : (
                      <Badge variant="secondary">
                        <Lock className="h-3 w-3" /> Private
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate font-semibold text-foreground">{p.title}</h3>
                    <Badge variant="outline">{SERVICE_TYPE_LABELS[p.serviceType]}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {customerName(db, p.customerId)}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {p.completedAt ? `Completed ${formatDate(p.completedAt)}` : "In progress"} ·{" "}
                    {p.beforePhotos.length + p.afterPhotos.length} photos
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ProjectForm open={formOpen} onClose={() => setFormOpen(false)} />
    </div>
  );
}
