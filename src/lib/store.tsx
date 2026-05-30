"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Customer,
  DatabaseShape,
  Estimate,
  FollowUp,
  Invoice,
  Job,
  Note,
  OrgSettings,
  Payment,
  Project,
} from "@/lib/types";
import { createEmptyDatabase, createSeedDatabase } from "@/lib/demo-data";
import { estimateTotals } from "@/lib/calc";
import { uid } from "@/lib/utils";
import { publicFeatures } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import {
  ENCODERS,
  deleteRow,
  loadDatabase,
  saveProfile,
  upsertRow,
} from "@/lib/supabase/db";
import { useToast } from "@/components/ui/toast";

const STORAGE_KEY = "opspilot.db.v1";

/**
 * Live mode (Supabase configured) is a build-time constant derived from
 * NEXT_PUBLIC vars, so it's identical on server and client — guaranteeing the
 * initial render is consistent and free of hydration mismatches.
 */
const LIVE = publicFeatures.supabase;

interface StoreContextValue {
  db: DatabaseShape;
  ready: boolean;
  live: boolean;
  resetDemo: () => void;

  upsertCustomer: (customer: Customer) => void;
  deleteCustomer: (id: string) => void;
  addCustomerNote: (customerId: string, body: string, author?: string) => void;
  markContacted: (customerId: string) => void;

  upsertJob: (job: Job) => void;
  deleteJob: (id: string) => void;
  updateJob: (id: string, patch: Partial<Job>) => void;

  upsertEstimate: (estimate: Estimate) => void;
  deleteEstimate: (id: string) => void;
  updateEstimate: (id: string, patch: Partial<Estimate>) => void;
  convertEstimateToInvoice: (estimateId: string) => Invoice | null;

  upsertInvoice: (invoice: Invoice) => void;
  deleteInvoice: (id: string) => void;
  updateInvoice: (id: string, patch: Partial<Invoice>) => void;
  addPayment: (invoiceId: string, payment: Omit<Payment, "id">) => void;

  upsertProject: (project: Project) => void;
  deleteProject: (id: string) => void;

  upsertFollowUp: (followUp: FollowUp) => void;
  updateFollowUp: (id: string, patch: Partial<FollowUp>) => void;
  deleteFollowUp: (id: string) => void;

  updateSettings: (patch: Partial<OrgSettings>) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function upsertIn<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((x) => x.id === item.id)
    ? list.map((x) => (x.id === item.id ? item : x))
    : [item, ...list];
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { toast } = useToast();
  const [db, setDb] = useState<DatabaseShape>(() =>
    LIVE ? createEmptyDatabase() : createSeedDatabase(),
  );
  const [ready, setReady] = useState(false);

  const dbRef = useRef<DatabaseShape>(db);
  const hydrated = useRef(false);
  const userIdRef = useRef<string>("");

  // Browser Supabase client (client-only; null in demo mode).
  const [supabase] = useState<SupabaseClient | null>(() =>
    typeof window === "undefined" ? null : createClient(),
  );

  // ---- Initial load -------------------------------------------------------
  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (LIVE && supabase) {
        try {
          const { db: loaded, userId } = await loadDatabase(supabase);
          if (cancelled) return;
          userIdRef.current = userId;
          dbRef.current = loaded;
          setDb(loaded);
        } catch (err) {
          // "Not authenticated" is expected for public visitors (e.g. portal).
          if (!(err instanceof Error && err.message === "Not authenticated")) {
            console.error("Failed to load data from Supabase:", err);
          }
        } finally {
          if (!cancelled) {
            hydrated.current = true;
            setReady(true);
          }
        }
        return;
      }

      // Demo mode — localStorage.
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as DatabaseShape;
          if (parsed && parsed.customers) {
            dbRef.current = parsed;
            setDb(parsed);
          }
        } else {
          const seed = createSeedDatabase();
          dbRef.current = seed;
          setDb(seed);
        }
      } catch {
        const seed = createSeedDatabase();
        dbRef.current = seed;
        setDb(seed);
      } finally {
        hydrated.current = true;
        setReady(true);
      }
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  // ---- Persist to localStorage (demo mode only) + keep dbRef fresh --------
  useEffect(() => {
    dbRef.current = db;
    if (LIVE || !hydrated.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Storage full / unavailable — non-fatal in demo mode.
    }
  }, [db]);

  // ---- Core apply helper: optimistic local update + background persist ----
  const apply = useCallback(
    (
      mutator: (db: DatabaseShape) => DatabaseShape,
      persist?: (sb: SupabaseClient) => Promise<void>,
    ) => {
      const next = mutator(dbRef.current);
      dbRef.current = next;
      setDb(next);
      if (LIVE && supabase && persist) {
        persist(supabase).catch((err) => {
          console.error("Sync error:", err);
          toast({
            title: "Couldn't save changes",
            description: "Your change may not have synced. Check your connection and retry.",
            variant: "error",
          });
        });
      }
    },
    [supabase, toast],
  );

  const resetDemo = useCallback(() => {
    if (LIVE && supabase) {
      setReady(false);
      loadDatabase(supabase)
        .then(({ db: loaded, userId }) => {
          userIdRef.current = userId;
          dbRef.current = loaded;
          setDb(loaded);
        })
        .catch((err) => console.error("Reload failed:", err))
        .finally(() => setReady(true));
      return;
    }
    const fresh = createSeedDatabase();
    dbRef.current = fresh;
    setDb(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      /* ignore */
    }
  }, [supabase]);

  // ---- Customers ----------------------------------------------------------
  const upsertCustomer = useCallback(
    (customer: Customer) =>
      apply(
        (d) => ({ ...d, customers: upsertIn(d.customers, customer) }),
        (sb) => upsertRow(sb, "customers", ENCODERS.customers(userIdRef.current, customer)),
      ),
    [apply],
  );

  const deleteCustomer = useCallback(
    (id: string) =>
      apply(
        (d) => ({ ...d, customers: d.customers.filter((c) => c.id !== id) }),
        (sb) => deleteRow(sb, "customers", id),
      ),
    [apply],
  );

  const addCustomerNote = useCallback(
    (customerId: string, body: string, author = "You") => {
      const existing = dbRef.current.customers.find((c) => c.id === customerId);
      if (!existing) return;
      const note: Note = {
        id: uid("note"),
        body,
        author,
        createdAt: new Date().toISOString(),
      };
      const updated: Customer = {
        ...existing,
        notes: [note, ...existing.notes],
        lastContactedAt: new Date().toISOString(),
      };
      apply(
        (d) => ({ ...d, customers: d.customers.map((c) => (c.id === customerId ? updated : c)) }),
        (sb) => upsertRow(sb, "customers", ENCODERS.customers(userIdRef.current, updated)),
      );
    },
    [apply],
  );

  const markContacted = useCallback(
    (customerId: string) => {
      const existing = dbRef.current.customers.find((c) => c.id === customerId);
      if (!existing) return;
      const updated: Customer = { ...existing, lastContactedAt: new Date().toISOString() };
      apply(
        (d) => ({ ...d, customers: d.customers.map((c) => (c.id === customerId ? updated : c)) }),
        (sb) => upsertRow(sb, "customers", ENCODERS.customers(userIdRef.current, updated)),
      );
    },
    [apply],
  );

  // ---- Jobs ---------------------------------------------------------------
  const upsertJob = useCallback(
    (job: Job) =>
      apply(
        (d) => ({ ...d, jobs: upsertIn(d.jobs, job) }),
        (sb) => upsertRow(sb, "jobs", ENCODERS.jobs(userIdRef.current, job)),
      ),
    [apply],
  );

  const deleteJob = useCallback(
    (id: string) =>
      apply(
        (d) => ({ ...d, jobs: d.jobs.filter((j) => j.id !== id) }),
        (sb) => deleteRow(sb, "jobs", id),
      ),
    [apply],
  );

  const updateJob = useCallback(
    (id: string, patch: Partial<Job>) => {
      const existing = dbRef.current.jobs.find((j) => j.id === id);
      if (!existing) return;
      const updated: Job = { ...existing, ...patch };
      apply(
        (d) => ({ ...d, jobs: d.jobs.map((j) => (j.id === id ? updated : j)) }),
        (sb) => upsertRow(sb, "jobs", ENCODERS.jobs(userIdRef.current, updated)),
      );
    },
    [apply],
  );

  // ---- Estimates ----------------------------------------------------------
  const upsertEstimate = useCallback(
    (estimate: Estimate) =>
      apply(
        (d) => ({ ...d, estimates: upsertIn(d.estimates, estimate) }),
        (sb) => upsertRow(sb, "estimates", ENCODERS.estimates(userIdRef.current, estimate)),
      ),
    [apply],
  );

  const deleteEstimate = useCallback(
    (id: string) =>
      apply(
        (d) => ({ ...d, estimates: d.estimates.filter((e) => e.id !== id) }),
        (sb) => deleteRow(sb, "estimates", id),
      ),
    [apply],
  );

  const updateEstimate = useCallback(
    (id: string, patch: Partial<Estimate>) => {
      const existing = dbRef.current.estimates.find((e) => e.id === id);
      if (!existing) return;
      const updated: Estimate = { ...existing, ...patch };
      apply(
        (d) => ({ ...d, estimates: d.estimates.map((e) => (e.id === id ? updated : e)) }),
        (sb) => upsertRow(sb, "estimates", ENCODERS.estimates(userIdRef.current, updated)),
      );
    },
    [apply],
  );

  const convertEstimateToInvoice = useCallback(
    (estimateId: string): Invoice | null => {
      const current = dbRef.current;
      const estimate = current.estimates.find((e) => e.id === estimateId);
      if (!estimate) return null;
      const now = new Date();
      const due = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
      const invoice: Invoice = {
        id: uid("inv"),
        number: `INV-${2090 + current.invoices.length}`,
        customerId: estimate.customerId,
        estimateId: estimate.id,
        title: estimate.title,
        status: "draft",
        lineItems: estimate.lineItems.map((li) => ({ ...li, id: uid("ili") })),
        taxRate: estimate.taxRate,
        payments: [],
        issuedAt: now.toISOString(),
        dueDate: due.toISOString(),
        notes: null,
        createdAt: now.toISOString(),
      };
      apply(
        (d) => ({ ...d, invoices: [invoice, ...d.invoices] }),
        (sb) => upsertRow(sb, "invoices", ENCODERS.invoices(userIdRef.current, invoice)),
      );
      return invoice;
    },
    [apply],
  );

  // ---- Invoices -----------------------------------------------------------
  const upsertInvoice = useCallback(
    (invoice: Invoice) =>
      apply(
        (d) => ({ ...d, invoices: upsertIn(d.invoices, invoice) }),
        (sb) => upsertRow(sb, "invoices", ENCODERS.invoices(userIdRef.current, invoice)),
      ),
    [apply],
  );

  const deleteInvoice = useCallback(
    (id: string) =>
      apply(
        (d) => ({ ...d, invoices: d.invoices.filter((i) => i.id !== id) }),
        (sb) => deleteRow(sb, "invoices", id),
      ),
    [apply],
  );

  const updateInvoice = useCallback(
    (id: string, patch: Partial<Invoice>) => {
      const existing = dbRef.current.invoices.find((i) => i.id === id);
      if (!existing) return;
      const updated: Invoice = { ...existing, ...patch };
      apply(
        (d) => ({ ...d, invoices: d.invoices.map((i) => (i.id === id ? updated : i)) }),
        (sb) => upsertRow(sb, "invoices", ENCODERS.invoices(userIdRef.current, updated)),
      );
    },
    [apply],
  );

  const addPayment = useCallback(
    (invoiceId: string, payment: Omit<Payment, "id">) => {
      const existing = dbRef.current.invoices.find((i) => i.id === invoiceId);
      if (!existing) return;
      const full: Payment = { ...payment, id: uid("pay") };
      const updated: Invoice = {
        ...existing,
        payments: [...existing.payments, full],
        status: existing.status === "draft" ? "sent" : existing.status,
      };
      apply(
        (d) => ({ ...d, invoices: d.invoices.map((i) => (i.id === invoiceId ? updated : i)) }),
        (sb) => upsertRow(sb, "invoices", ENCODERS.invoices(userIdRef.current, updated)),
      );
    },
    [apply],
  );

  // ---- Projects -----------------------------------------------------------
  const upsertProject = useCallback(
    (project: Project) =>
      apply(
        (d) => ({ ...d, projects: upsertIn(d.projects, project) }),
        (sb) => upsertRow(sb, "projects", ENCODERS.projects(userIdRef.current, project)),
      ),
    [apply],
  );

  const deleteProject = useCallback(
    (id: string) =>
      apply(
        (d) => ({ ...d, projects: d.projects.filter((p) => p.id !== id) }),
        (sb) => deleteRow(sb, "projects", id),
      ),
    [apply],
  );

  // ---- Follow-ups ---------------------------------------------------------
  const upsertFollowUp = useCallback(
    (followUp: FollowUp) =>
      apply(
        (d) => ({ ...d, followUps: upsertIn(d.followUps, followUp) }),
        (sb) => upsertRow(sb, "follow_ups", ENCODERS.follow_ups(userIdRef.current, followUp)),
      ),
    [apply],
  );

  const updateFollowUp = useCallback(
    (id: string, patch: Partial<FollowUp>) => {
      const existing = dbRef.current.followUps.find((f) => f.id === id);
      if (!existing) return;
      const updated: FollowUp = { ...existing, ...patch };
      apply(
        (d) => ({ ...d, followUps: d.followUps.map((f) => (f.id === id ? updated : f)) }),
        (sb) => upsertRow(sb, "follow_ups", ENCODERS.follow_ups(userIdRef.current, updated)),
      );
    },
    [apply],
  );

  const deleteFollowUp = useCallback(
    (id: string) =>
      apply(
        (d) => ({ ...d, followUps: d.followUps.filter((f) => f.id !== id) }),
        (sb) => deleteRow(sb, "follow_ups", id),
      ),
    [apply],
  );

  // ---- Settings -----------------------------------------------------------
  const updateSettings = useCallback(
    (patch: Partial<OrgSettings>) =>
      apply(
        (d) => ({ ...d, settings: { ...d.settings, ...patch } }),
        (sb) => saveProfile(sb, userIdRef.current, patch),
      ),
    [apply],
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      db,
      ready,
      live: LIVE,
      resetDemo,
      upsertCustomer,
      deleteCustomer,
      addCustomerNote,
      markContacted,
      upsertJob,
      deleteJob,
      updateJob,
      upsertEstimate,
      deleteEstimate,
      updateEstimate,
      convertEstimateToInvoice,
      upsertInvoice,
      deleteInvoice,
      updateInvoice,
      addPayment,
      upsertProject,
      deleteProject,
      upsertFollowUp,
      updateFollowUp,
      deleteFollowUp,
      updateSettings,
    }),
    [
      db,
      ready,
      resetDemo,
      upsertCustomer,
      deleteCustomer,
      addCustomerNote,
      markContacted,
      upsertJob,
      deleteJob,
      updateJob,
      upsertEstimate,
      deleteEstimate,
      updateEstimate,
      convertEstimateToInvoice,
      upsertInvoice,
      deleteInvoice,
      updateInvoice,
      addPayment,
      upsertProject,
      deleteProject,
      upsertFollowUp,
      updateFollowUp,
      deleteFollowUp,
      updateSettings,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

/** Access the OpsPilot data store. Must be used within <StoreProvider>. */
export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used within a StoreProvider");
  }
  return ctx;
}

// Convenience selectors / helpers ------------------------------------------

export function useCustomer(id: string | undefined): Customer | undefined {
  const { db } = useStore();
  return useMemo(() => db.customers.find((c) => c.id === id), [db.customers, id]);
}

export function customerName(db: DatabaseShape, id: string): string {
  return db.customers.find((c) => c.id === id)?.name ?? "Unknown customer";
}

/** Build a blank estimate skeleton with the org default tax rate. */
export function blankEstimate(db: DatabaseShape, customerId: string): Estimate {
  const now = new Date();
  const validUntil = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  return {
    id: uid("est"),
    number: `EST-${1044 + db.estimates.length}`,
    customerId,
    title: "",
    serviceType: db.settings.primaryService,
    status: "draft",
    scopeOfWork: "",
    lineItems: [],
    taxRate: db.settings.defaultTaxRate,
    notes: null,
    validUntil: validUntil.toISOString(),
    createdAt: now.toISOString(),
    sentAt: null,
    decidedAt: null,
  };
}

export { estimateTotals };
