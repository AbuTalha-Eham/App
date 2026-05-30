"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Images, ShieldCheck, Loader2 } from "lucide-react";
import { StoreProvider, useStore } from "@/lib/store";
import { DataReady } from "@/components/data-ready";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { SERVICE_TYPE_LABELS, type Project } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { publicFeatures } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import { fetchPublicProject } from "@/lib/supabase/db";

export default function PortalPage() {
  return (
    <StoreProvider>
      <div className="min-h-dvh bg-background">
        <header className="flex items-center justify-between border-b border-border px-6 py-4">
          <Logo />
          <ThemeToggle />
        </header>
        <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
          <DataReady fallback={<div className="h-96" />}>
            <PortalContent />
          </DataReady>
        </main>
      </div>
    </StoreProvider>
  );
}

function PortalContent() {
  const params = useParams<{ token: string }>();
  const { db } = useStore();

  const storeProject = useMemo(
    () => db.projects.find((p) => p.shareToken === params.token),
    [db.projects, params.token],
  );

  // In live mode an anonymous visitor's store is empty (no session), so fetch
  // the public project directly by token (allowed by the public RLS policy).
  const [fetched, setFetched] = useState<Project | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (storeProject || !publicFeatures.supabase) return;
    const sb = createClient();
    if (!sb) return;
    setLoading(true);
    fetchPublicProject(sb, params.token)
      .then(setFetched)
      .catch(() => setFetched(null))
      .finally(() => setLoading(false));
  }, [storeProject, params.token]);

  const project = storeProject ?? fetched;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (!project || !project.isPublic) {
    return (
      <EmptyState
        icon={ShieldCheck}
        title="This project isn't available"
        description="The link may be private or expired. Please contact the business that shared it with you."
      />
    );
  }

  const customer = db.customers.find((c) => c.id === project.customerId);
  const allPhotos = [
    ...project.beforePhotos.map((p) => ({ ...p, label: "Before" })),
    ...project.afterPhotos.map((p) => ({ ...p, label: "After" })),
  ];

  return (
    <div className="space-y-8">
      <div className="text-center">
        <p className="text-sm font-medium text-primary">{db.settings.businessName}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">{project.title}</h1>
        <div className="mt-3 flex items-center justify-center gap-2">
          <Badge variant="outline">{SERVICE_TYPE_LABELS[project.serviceType]}</Badge>
          {project.completedAt ? (
            <Badge variant="success">Completed {formatDate(project.completedAt)}</Badge>
          ) : null}
        </div>
        {customer ? (
          <p className="mt-3 text-sm text-muted-foreground">Prepared for {customer.name}</p>
        ) : null}
      </div>

      {project.description ? (
        <p className="mx-auto max-w-2xl text-center leading-relaxed text-muted-foreground">
          {project.description}
        </p>
      ) : null}

      {allPhotos.length ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {allPhotos.map((p) => (
            <figure
              key={p.id}
              className="overflow-hidden rounded-2xl border border-border bg-muted shadow-sm"
            >
              <div className="relative">
                <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">
                  {p.label}
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={p.caption ?? p.label} className="w-full object-cover" />
              </div>
              {p.caption ? (
                <figcaption className="p-3 text-sm text-muted-foreground">{p.caption}</figcaption>
              ) : null}
            </figure>
          ))}
        </div>
      ) : (
        <EmptyState icon={Images} title="No photos yet" description="Check back soon." />
      )}

      <footer className="border-t border-border pt-6 text-center text-sm text-muted-foreground">
        <p>
          Interested in similar work? Contact {db.settings.businessName} at{" "}
          <a href={`mailto:${db.settings.email}`} className="text-primary hover:underline">
            {db.settings.email}
          </a>
        </p>
        <p className="mt-2 text-xs">Powered by OpsPilot AI</p>
      </footer>
    </div>
  );
}
