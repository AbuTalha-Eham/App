/**
 * Domain types for OpsPilot AI.
 *
 * These mirror the Postgres schema in `supabase/schema.sql`. The same shapes
 * are used by the in-browser demo store and by the Supabase data layer so the
 * UI is agnostic to the backend.
 */

export type CustomerStatus = "lead" | "active" | "inactive";

export interface Attachment {
  id: string;
  name: string;
  url: string;
  type: string; // mime-ish, e.g. "image/jpeg" | "application/pdf"
  size?: number;
  uploadedAt: string;
}

export interface Note {
  id: string;
  body: string;
  author: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  status: CustomerStatus;
  tags: string[];
  source: string | null; // referral, google, repeat, etc.
  notes: Note[];
  attachments: Attachment[];
  lastContactedAt: string | null;
  createdAt: string;
}

export type ServiceType =
  | "painting"
  | "tree_care"
  | "landscaping"
  | "roofing"
  | "cleaning"
  | "general_contracting"
  | "other";

export type JobStatus =
  | "scheduled"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "on_hold";

export interface CrewMember {
  id: string;
  name: string;
  role: string;
  color: string; // hex / hsl token for calendar chips
}

export interface Job {
  id: string;
  customerId: string;
  title: string;
  serviceType: ServiceType;
  status: JobStatus;
  start: string; // ISO datetime
  end: string; // ISO datetime
  crewIds: string[];
  address: string | null;
  value: number; // expected revenue
  notes: string | null;
  estimateId: string | null;
  createdAt: string;
}

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export type EstimateStatus =
  | "draft"
  | "sent"
  | "accepted"
  | "declined"
  | "expired";

export interface Estimate {
  id: string;
  number: string;
  customerId: string;
  title: string;
  serviceType: ServiceType;
  status: EstimateStatus;
  scopeOfWork: string;
  lineItems: LineItem[];
  taxRate: number; // percentage, e.g. 8.25
  notes: string | null;
  validUntil: string;
  createdAt: string;
  sentAt: string | null;
  decidedAt: string | null;
}

export type InvoiceStatus =
  | "draft"
  | "sent"
  | "partial"
  | "paid"
  | "overdue"
  | "void";

export type PaymentMethod = "card" | "cash" | "check" | "ach" | "other";

export interface Payment {
  id: string;
  amount: number;
  method: PaymentMethod;
  date: string;
  reference: string | null;
}

export interface Invoice {
  id: string;
  number: string;
  customerId: string;
  estimateId: string | null;
  title: string;
  status: InvoiceStatus;
  lineItems: LineItem[];
  taxRate: number;
  payments: Payment[];
  issuedAt: string;
  dueDate: string;
  notes: string | null;
  createdAt: string;
}

export interface ProjectPhoto {
  id: string;
  url: string;
  caption: string | null;
}

export interface Project {
  id: string;
  customerId: string;
  title: string;
  description: string | null;
  serviceType: ServiceType;
  beforePhotos: ProjectPhoto[];
  afterPhotos: ProjectPhoto[];
  isPublic: boolean;
  shareToken: string;
  completedAt: string | null;
  createdAt: string;
}

export type FollowUpType =
  | "estimate_reminder"
  | "review_request"
  | "re_engagement"
  | "check_in";

export type FollowUpStatus = "scheduled" | "sent" | "completed" | "dismissed";
export type FollowUpChannel = "email" | "sms";

export interface FollowUp {
  id: string;
  customerId: string;
  type: FollowUpType;
  status: FollowUpStatus;
  channel: FollowUpChannel;
  subject: string;
  message: string;
  dueDate: string;
  relatedId: string | null; // estimate / invoice / project id
  createdAt: string;
  sentAt: string | null;
}

export interface OrgSettings {
  businessName: string;
  ownerName: string;
  email: string;
  phone: string;
  primaryService: ServiceType;
  defaultTaxRate: number;
  plan: "demo" | "starter" | "pro" | "scale";
}

/** The full database snapshot used by the demo store. */
export interface DatabaseShape {
  settings: OrgSettings;
  crew: CrewMember[];
  customers: Customer[];
  jobs: Job[];
  estimates: Estimate[];
  invoices: Invoice[];
  projects: Project[];
  followUps: FollowUp[];
}

export const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  painting: "Painting",
  tree_care: "Tree Care",
  landscaping: "Landscaping",
  roofing: "Roofing",
  cleaning: "Cleaning",
  general_contracting: "General Contracting",
  other: "Other",
};

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  scheduled: "Scheduled",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
  on_hold: "On Hold",
};
