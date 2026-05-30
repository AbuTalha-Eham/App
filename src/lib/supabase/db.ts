/**
 * Supabase data adapter (client-side).
 *
 * Maps between the database row shapes (snake_case, defined in
 * supabase/schema.sql) and the app's domain types (camelCase, in
 * src/lib/types.ts), and provides load + persist helpers used by the store
 * when Supabase is configured. RLS enforces per-user isolation, so queries
 * never need an explicit owner filter — the policies handle it.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Attachment,
  CrewMember,
  Customer,
  DatabaseShape,
  Estimate,
  FollowUp,
  Invoice,
  Job,
  LineItem,
  Note,
  OrgSettings,
  Payment,
  Project,
  ProjectPhoto,
  ServiceType,
} from "@/lib/types";

type Row = Record<string, unknown>;

const num = (v: unknown, fallback = 0): number => {
  const n = typeof v === "string" ? parseFloat(v) : (v as number);
  return Number.isFinite(n) ? n : fallback;
};
const str = (v: unknown): string => (typeof v === "string" ? v : "");
const strOrNull = (v: unknown): string | null => (typeof v === "string" && v.length ? v : null);
const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

// ---------------------------------------------------------------------------
// Settings / profile
// ---------------------------------------------------------------------------
function rowToSettings(r: Row | null, fallbackEmail: string): OrgSettings {
  return {
    businessName: r ? str(r.business_name) || "My Business" : "My Business",
    ownerName: r ? str(r.owner_name) : "",
    email: r ? str(r.email) || fallbackEmail : fallbackEmail,
    phone: r ? str(r.phone) : "",
    primaryService: (r?.primary_service as ServiceType) ?? "other",
    defaultTaxRate: num(r?.default_tax_rate),
    plan: ((r?.plan as OrgSettings["plan"]) ?? "starter"),
  };
}

export function settingsToProfile(userId: string, s: Partial<OrgSettings>): Row {
  const row: Row = { id: userId, updated_at: new Date().toISOString() };
  if (s.businessName !== undefined) row.business_name = s.businessName;
  if (s.ownerName !== undefined) row.owner_name = s.ownerName;
  if (s.email !== undefined) row.email = s.email;
  if (s.phone !== undefined) row.phone = s.phone;
  if (s.primaryService !== undefined) row.primary_service = s.primaryService;
  if (s.defaultTaxRate !== undefined) row.default_tax_rate = s.defaultTaxRate;
  if (s.plan !== undefined) row.plan = s.plan;
  return row;
}

// ---------------------------------------------------------------------------
// Crew
// ---------------------------------------------------------------------------
const rowToCrew = (r: Row): CrewMember => ({
  id: str(r.id),
  name: str(r.name),
  role: str(r.role) || "Crew",
  color: str(r.color) || "#6366f1",
});
const crewToRow = (ownerId: string, c: CrewMember): Row => ({
  id: c.id,
  owner_id: ownerId,
  name: c.name,
  role: c.role,
  color: c.color,
});

// ---------------------------------------------------------------------------
// Customers
// ---------------------------------------------------------------------------
const rowToCustomer = (r: Row): Customer => ({
  id: str(r.id),
  name: str(r.name),
  company: strOrNull(r.company),
  email: strOrNull(r.email),
  phone: strOrNull(r.phone),
  address: strOrNull(r.address),
  city: strOrNull(r.city),
  state: strOrNull(r.state),
  zip: strOrNull(r.zip),
  status: (r.status as Customer["status"]) ?? "lead",
  tags: arr<string>(r.tags),
  source: strOrNull(r.source),
  notes: arr<Note>(r.notes),
  attachments: arr<Attachment>(r.attachments),
  lastContactedAt: strOrNull(r.last_contacted_at),
  createdAt: str(r.created_at) || new Date().toISOString(),
});
const customerToRow = (ownerId: string, c: Customer): Row => ({
  id: c.id,
  owner_id: ownerId,
  name: c.name,
  company: c.company,
  email: c.email,
  phone: c.phone,
  address: c.address,
  city: c.city,
  state: c.state,
  zip: c.zip,
  status: c.status,
  tags: c.tags,
  source: c.source,
  notes: c.notes,
  attachments: c.attachments,
  last_contacted_at: c.lastContactedAt,
  created_at: c.createdAt,
});

// ---------------------------------------------------------------------------
// Estimates
// ---------------------------------------------------------------------------
const rowToEstimate = (r: Row): Estimate => ({
  id: str(r.id),
  number: str(r.number),
  customerId: str(r.customer_id),
  title: str(r.title),
  serviceType: (r.service_type as ServiceType) ?? "other",
  status: (r.status as Estimate["status"]) ?? "draft",
  scopeOfWork: str(r.scope_of_work),
  lineItems: arr<LineItem>(r.line_items),
  taxRate: num(r.tax_rate),
  notes: strOrNull(r.notes),
  validUntil: str(r.valid_until) || new Date().toISOString(),
  createdAt: str(r.created_at) || new Date().toISOString(),
  sentAt: strOrNull(r.sent_at),
  decidedAt: strOrNull(r.decided_at),
});
const estimateToRow = (ownerId: string, e: Estimate): Row => ({
  id: e.id,
  owner_id: ownerId,
  number: e.number,
  customer_id: e.customerId || null,
  title: e.title,
  service_type: e.serviceType,
  status: e.status,
  scope_of_work: e.scopeOfWork,
  line_items: e.lineItems,
  tax_rate: e.taxRate,
  notes: e.notes,
  valid_until: e.validUntil,
  sent_at: e.sentAt,
  decided_at: e.decidedAt,
  created_at: e.createdAt,
});

// ---------------------------------------------------------------------------
// Invoices
// ---------------------------------------------------------------------------
const rowToInvoice = (r: Row): Invoice => ({
  id: str(r.id),
  number: str(r.number),
  customerId: str(r.customer_id),
  estimateId: strOrNull(r.estimate_id),
  title: str(r.title),
  status: (r.status as Invoice["status"]) ?? "draft",
  lineItems: arr<LineItem>(r.line_items),
  taxRate: num(r.tax_rate),
  payments: arr<Payment>(r.payments),
  issuedAt: str(r.issued_at) || new Date().toISOString(),
  dueDate: str(r.due_date) || new Date().toISOString(),
  notes: strOrNull(r.notes),
  createdAt: str(r.created_at) || new Date().toISOString(),
});
const invoiceToRow = (ownerId: string, i: Invoice): Row => ({
  id: i.id,
  owner_id: ownerId,
  number: i.number,
  customer_id: i.customerId || null,
  estimate_id: i.estimateId,
  title: i.title,
  status: i.status,
  line_items: i.lineItems,
  tax_rate: i.taxRate,
  payments: i.payments,
  issued_at: i.issuedAt,
  due_date: i.dueDate,
  notes: i.notes,
  created_at: i.createdAt,
});

// ---------------------------------------------------------------------------
// Jobs
// ---------------------------------------------------------------------------
const rowToJob = (r: Row): Job => ({
  id: str(r.id),
  customerId: str(r.customer_id),
  title: str(r.title),
  serviceType: (r.service_type as ServiceType) ?? "other",
  status: (r.status as Job["status"]) ?? "scheduled",
  start: str(r.start_at) || new Date().toISOString(),
  end: str(r.end_at) || new Date().toISOString(),
  crewIds: arr<string>(r.crew_ids),
  address: strOrNull(r.address),
  value: num(r.value),
  notes: strOrNull(r.notes),
  estimateId: strOrNull(r.estimate_id),
  createdAt: str(r.created_at) || new Date().toISOString(),
});
const jobToRow = (ownerId: string, j: Job): Row => ({
  id: j.id,
  owner_id: ownerId,
  customer_id: j.customerId || null,
  title: j.title,
  service_type: j.serviceType,
  status: j.status,
  start_at: j.start,
  end_at: j.end,
  crew_ids: j.crewIds,
  address: j.address,
  value: j.value,
  notes: j.notes,
  estimate_id: j.estimateId,
  created_at: j.createdAt,
});

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------
const rowToProject = (r: Row): Project => ({
  id: str(r.id),
  customerId: str(r.customer_id),
  title: str(r.title),
  description: strOrNull(r.description),
  serviceType: (r.service_type as ServiceType) ?? "other",
  beforePhotos: arr<ProjectPhoto>(r.before_photos),
  afterPhotos: arr<ProjectPhoto>(r.after_photos),
  isPublic: Boolean(r.is_public),
  shareToken: str(r.share_token),
  completedAt: strOrNull(r.completed_at),
  createdAt: str(r.created_at) || new Date().toISOString(),
});
const projectToRow = (ownerId: string, p: Project): Row => ({
  id: p.id,
  owner_id: ownerId,
  customer_id: p.customerId || null,
  title: p.title,
  description: p.description,
  service_type: p.serviceType,
  before_photos: p.beforePhotos,
  after_photos: p.afterPhotos,
  is_public: p.isPublic,
  share_token: p.shareToken,
  completed_at: p.completedAt,
  created_at: p.createdAt,
});

// ---------------------------------------------------------------------------
// Follow-ups
// ---------------------------------------------------------------------------
const rowToFollowUp = (r: Row): FollowUp => ({
  id: str(r.id),
  customerId: str(r.customer_id),
  type: (r.type as FollowUp["type"]) ?? "check_in",
  status: (r.status as FollowUp["status"]) ?? "scheduled",
  channel: (r.channel as FollowUp["channel"]) ?? "email",
  subject: str(r.subject),
  message: str(r.message),
  dueDate: str(r.due_date) || new Date().toISOString(),
  relatedId: strOrNull(r.related_id),
  createdAt: str(r.created_at) || new Date().toISOString(),
  sentAt: strOrNull(r.sent_at),
});
const followUpToRow = (ownerId: string, f: FollowUp): Row => ({
  id: f.id,
  owner_id: ownerId,
  customer_id: f.customerId || null,
  type: f.type,
  status: f.status,
  channel: f.channel,
  subject: f.subject,
  message: f.message,
  due_date: f.dueDate,
  related_id: f.relatedId,
  sent_at: f.sentAt,
  created_at: f.createdAt,
});

// ---------------------------------------------------------------------------
// Entity → table + row encoders (used by the store's persist layer)
// ---------------------------------------------------------------------------
export const ENCODERS = {
  customers: customerToRow,
  estimates: estimateToRow,
  invoices: invoiceToRow,
  jobs: jobToRow,
  projects: projectToRow,
  follow_ups: followUpToRow,
  crew_members: crewToRow,
} as const;

export type Table = keyof typeof ENCODERS;

// ---------------------------------------------------------------------------
// Load + persist
// ---------------------------------------------------------------------------
export async function loadDatabase(
  supabase: SupabaseClient,
): Promise<{ db: DatabaseShape; userId: string }> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    throw new Error("Not authenticated");
  }

  const [profile, crew, customers, estimates, invoices, jobs, projects, followUps] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("crew_members").select("*").order("created_at"),
      supabase.from("customers").select("*").order("created_at", { ascending: false }),
      supabase.from("estimates").select("*").order("created_at", { ascending: false }),
      supabase.from("invoices").select("*").order("created_at", { ascending: false }),
      supabase.from("jobs").select("*").order("start_at"),
      supabase.from("projects").select("*").order("created_at", { ascending: false }),
      supabase.from("follow_ups").select("*").order("due_date"),
    ]);

  const firstError =
    crew.error || customers.error || estimates.error || invoices.error || jobs.error ||
    projects.error || followUps.error;
  if (firstError) throw firstError;

  const db: DatabaseShape = {
    settings: rowToSettings(profile.data as Row | null, user.email ?? ""),
    crew: ((crew.data as Row[]) ?? []).map(rowToCrew),
    customers: ((customers.data as Row[]) ?? []).map(rowToCustomer),
    estimates: ((estimates.data as Row[]) ?? []).map(rowToEstimate),
    invoices: ((invoices.data as Row[]) ?? []).map(rowToInvoice),
    jobs: ((jobs.data as Row[]) ?? []).map(rowToJob),
    projects: ((projects.data as Row[]) ?? []).map(rowToProject),
    followUps: ((followUps.data as Row[]) ?? []).map(rowToFollowUp),
  };

  return { db, userId: user.id };
}

export async function upsertRow(
  supabase: SupabaseClient,
  table: Table,
  row: Row,
): Promise<void> {
  const { error } = await supabase.from(table).upsert(row);
  if (error) throw error;
}

export async function deleteRow(
  supabase: SupabaseClient,
  table: Table,
  id: string,
): Promise<void> {
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) throw error;
}

export async function saveProfile(
  supabase: SupabaseClient,
  userId: string,
  patch: Partial<OrgSettings>,
): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .upsert(settingsToProfile(userId, patch));
  if (error) throw error;
}

/**
 * Fetch a single public project by its share token (no auth required — relies
 * on the `projects_select_public` RLS policy). Used by the customer portal in
 * live mode.
 */
export async function fetchPublicProject(
  supabase: SupabaseClient,
  token: string,
): Promise<Project | null> {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("share_token", token)
    .eq("is_public", true)
    .maybeSingle();
  if (error || !data) return null;
  return rowToProject(data as Row);
}
