import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { humanize } from "@/lib/utils";
import type {
  CustomerStatus,
  EstimateStatus,
  FollowUpStatus,
  InvoiceStatus,
  JobStatus,
} from "@/lib/types";

const CUSTOMER: Record<CustomerStatus, BadgeVariant> = {
  active: "success",
  lead: "info",
  inactive: "secondary",
};

const JOB: Record<JobStatus, BadgeVariant> = {
  scheduled: "info",
  in_progress: "warning",
  completed: "success",
  cancelled: "destructive",
  on_hold: "secondary",
};

const ESTIMATE: Record<EstimateStatus, BadgeVariant> = {
  draft: "secondary",
  sent: "info",
  accepted: "success",
  declined: "destructive",
  expired: "warning",
};

const INVOICE: Record<InvoiceStatus, BadgeVariant> = {
  draft: "secondary",
  sent: "info",
  partial: "warning",
  paid: "success",
  overdue: "destructive",
  void: "secondary",
};

const FOLLOWUP: Record<FollowUpStatus, BadgeVariant> = {
  scheduled: "info",
  sent: "success",
  completed: "success",
  dismissed: "secondary",
};

type Kind = "customer" | "job" | "estimate" | "invoice" | "followup";

const MAPS: Record<Kind, Record<string, BadgeVariant>> = {
  customer: CUSTOMER,
  job: JOB,
  estimate: ESTIMATE,
  invoice: INVOICE,
  followup: FOLLOWUP,
};

export function StatusBadge({
  kind,
  status,
}: {
  kind: Kind;
  status: string;
}) {
  const variant = MAPS[kind][status] ?? "secondary";
  return <Badge variant={variant}>{humanize(status)}</Badge>;
}
