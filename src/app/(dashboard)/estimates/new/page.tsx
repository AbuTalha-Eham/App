"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DataReady } from "@/components/data-ready";
import { PageHeader } from "@/components/page-header";
import { EstimateEditor } from "@/components/estimates/estimate-editor";
import { Skeleton } from "@/components/ui/skeleton";

export default function NewEstimatePage() {
  return (
    <DataReady>
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
        <NewEstimateInner />
      </Suspense>
    </DataReady>
  );
}

function NewEstimateInner() {
  const searchParams = useSearchParams();
  const customerId = searchParams.get("customerId") ?? undefined;

  return (
    <div className="space-y-6">
      <Link
        href="/estimates"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Estimates
      </Link>
      <PageHeader
        title="New estimate"
        description="Describe the job and let AI draft the scope and pricing."
      />
      <EstimateEditor mode="new" defaultCustomerId={customerId} />
    </div>
  );
}
