import type {
  Customer,
  CrewMember,
  DatabaseShape,
  Estimate,
  FollowUp,
  Invoice,
  Job,
  OrgSettings,
  Project,
} from "@/lib/types";

/**
 * Deterministic-ish demo dataset used when Supabase is not configured.
 * Dates are computed relative to "now" so the calendar and dashboard always
 * look alive. This module must only be evaluated on the client (the demo store
 * is client-side) to avoid SSR hydration mismatches.
 */

const HOUR = 1000 * 60 * 60;
const DAY = HOUR * 24;

function iso(offsetDays: number, hour = 9, minute = 0): string {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return new Date(d.getTime() + offsetDays * DAY).toISOString();
}

function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * DAY).toISOString();
}

const crew: CrewMember[] = [
  { id: "crew_1", name: "Marcus Reed", role: "Lead Tech", color: "#6366f1" },
  { id: "crew_2", name: "Diego Alvarez", role: "Crew", color: "#10b981" },
  { id: "crew_3", name: "Priya Sharma", role: "Crew", color: "#f59e0b" },
  { id: "crew_4", name: "Sam Carter", role: "Estimator", color: "#ec4899" },
];

const settings: OrgSettings = {
  businessName: "Summit Pro Services",
  ownerName: "Jordan Blake",
  email: "jordan@summitpro.example",
  phone: "(555) 014-9920",
  primaryService: "painting",
  defaultTaxRate: 8.25,
  plan: "demo",
};

const customers: Customer[] = [
  {
    id: "cust_1",
    name: "Eleanor Whitfield",
    company: "Whitfield Estate",
    email: "eleanor@whitfield.example",
    phone: "(555) 201-3380",
    address: "418 Maple Crest Dr",
    city: "Asheville",
    state: "NC",
    zip: "28801",
    status: "active",
    tags: ["repeat", "premium"],
    source: "referral",
    notes: [
      {
        id: "note_1",
        body: "Prefers low-VOC paint. Gate code is 4471. Two dogs in the backyard.",
        author: "Jordan Blake",
        createdAt: isoDaysAgo(40),
      },
    ],
    attachments: [],
    lastContactedAt: isoDaysAgo(3),
    createdAt: isoDaysAgo(120),
  },
  {
    id: "cust_2",
    name: "Theo Nguyen",
    company: null,
    email: "theo.nguyen@example.com",
    phone: "(555) 884-1102",
    address: "92 Birchwood Ln",
    city: "Asheville",
    state: "NC",
    zip: "28804",
    status: "active",
    tags: ["commercial"],
    source: "google",
    notes: [],
    attachments: [],
    lastContactedAt: isoDaysAgo(11),
    createdAt: isoDaysAgo(80),
  },
  {
    id: "cust_3",
    name: "Marisol Ferreira",
    company: "Ferreira Rentals LLC",
    email: "marisol@ferreirarentals.example",
    phone: "(555) 663-7741",
    address: "1200 Riverside Ave",
    city: "Hendersonville",
    state: "NC",
    zip: "28792",
    status: "lead",
    tags: ["property-manager"],
    source: "website",
    notes: [
      {
        id: "note_2",
        body: "Manages 6 rental units. Wants a recurring maintenance arrangement.",
        author: "Sam Carter",
        createdAt: isoDaysAgo(9),
      },
    ],
    attachments: [],
    lastContactedAt: isoDaysAgo(9),
    createdAt: isoDaysAgo(9),
  },
  {
    id: "cust_4",
    name: "Grant Holloway",
    company: null,
    email: "grant.holloway@example.com",
    phone: "(555) 447-9015",
    address: "57 Oakhurst Rd",
    city: "Black Mountain",
    state: "NC",
    zip: "28711",
    status: "lead",
    tags: ["new"],
    source: "facebook",
    notes: [],
    attachments: [],
    lastContactedAt: isoDaysAgo(12),
    createdAt: isoDaysAgo(12),
  },
  {
    id: "cust_5",
    name: "Aisha Bello",
    company: "Bello Family",
    email: "aisha.bello@example.com",
    phone: "(555) 332-6688",
    address: "740 Sunset Ridge",
    city: "Asheville",
    state: "NC",
    zip: "28806",
    status: "active",
    tags: ["repeat"],
    source: "repeat",
    notes: [],
    attachments: [],
    lastContactedAt: isoDaysAgo(2),
    createdAt: isoDaysAgo(210),
  },
  {
    id: "cust_6",
    name: "Walter Kim",
    company: null,
    email: "walter.kim@example.com",
    phone: "(555) 770-2231",
    address: "16 Dogwood Ct",
    city: "Weaverville",
    state: "NC",
    zip: "28787",
    status: "inactive",
    tags: [],
    source: "referral",
    notes: [],
    attachments: [],
    lastContactedAt: isoDaysAgo(95),
    createdAt: isoDaysAgo(300),
  },
];

const estimates: Estimate[] = [
  {
    id: "est_1",
    number: "EST-1042",
    customerId: "cust_3",
    title: "Exterior repaint — 6 unit complex",
    serviceType: "painting",
    status: "sent",
    scopeOfWork:
      "Pressure wash all exterior surfaces, scrape and sand peeling areas, " +
      "prime bare wood, and apply two coats of premium exterior acrylic to " +
      "siding, trim, and doors across all six units.",
    lineItems: [
      { id: "li_1", description: "Surface prep & pressure washing", quantity: 6, unitPrice: 280 },
      { id: "li_2", description: "Premium exterior paint (labor + materials)", quantity: 6, unitPrice: 1850 },
      { id: "li_3", description: "Trim & door detailing", quantity: 6, unitPrice: 320 },
    ],
    taxRate: 8.25,
    notes: "Volume pricing applied for multi-unit project.",
    validUntil: iso(18),
    createdAt: isoDaysAgo(6),
    sentAt: isoDaysAgo(5),
    decidedAt: null,
  },
  {
    id: "est_2",
    number: "EST-1043",
    customerId: "cust_4",
    title: "Hazardous oak removal + stump grind",
    serviceType: "tree_care",
    status: "draft",
    scopeOfWork:
      "Remove one large dead oak (~60 ft) leaning toward the residence using " +
      "a controlled sectional dismantle. Includes crane-assisted limb removal, " +
      "full debris haul-off, and stump grinding to 8 inches below grade.",
    lineItems: [
      { id: "li_4", description: "Crane-assisted sectional removal", quantity: 1, unitPrice: 2400 },
      { id: "li_5", description: "Debris haul-off & cleanup", quantity: 1, unitPrice: 450 },
      { id: "li_6", description: "Stump grinding", quantity: 1, unitPrice: 380 },
    ],
    taxRate: 8.25,
    notes: null,
    validUntil: iso(25),
    createdAt: isoDaysAgo(1),
    sentAt: null,
    decidedAt: null,
  },
  {
    id: "est_3",
    number: "EST-1039",
    customerId: "cust_1",
    title: "Interior repaint — main floor",
    serviceType: "painting",
    status: "accepted",
    scopeOfWork:
      "Repaint living room, dining room, hallway, and kitchen. Patch nail " +
      "holes, caulk trim, apply one coat primer where needed and two finish " +
      "coats of low-VOC interior paint in customer-selected colors.",
    lineItems: [
      { id: "li_7", description: "Interior painting — main floor", quantity: 1, unitPrice: 4200 },
      { id: "li_8", description: "Trim & baseboard enamel", quantity: 1, unitPrice: 950 },
    ],
    taxRate: 8.25,
    notes: "Low-VOC paint per customer preference.",
    validUntil: iso(-2),
    createdAt: isoDaysAgo(22),
    sentAt: isoDaysAgo(21),
    decidedAt: isoDaysAgo(16),
  },
];

const invoices: Invoice[] = [
  {
    id: "inv_1",
    number: "INV-2087",
    customerId: "cust_1",
    estimateId: "est_3",
    title: "Interior repaint — main floor",
    status: "paid",
    lineItems: [
      { id: "ili_1", description: "Interior painting — main floor", quantity: 1, unitPrice: 4200 },
      { id: "ili_2", description: "Trim & baseboard enamel", quantity: 1, unitPrice: 950 },
    ],
    taxRate: 8.25,
    payments: [
      { id: "pay_1", amount: 5575.38, method: "card", date: isoDaysAgo(8), reference: "Stripe ch_demo1" },
    ],
    issuedAt: isoDaysAgo(14),
    dueDate: isoDaysAgo(0),
    notes: null,
    createdAt: isoDaysAgo(14),
  },
  {
    id: "inv_2",
    number: "INV-2088",
    customerId: "cust_5",
    estimateId: null,
    title: "Deck staining + power wash",
    status: "sent",
    lineItems: [
      { id: "ili_3", description: "Deck power wash", quantity: 1, unitPrice: 240 },
      { id: "ili_4", description: "Premium semi-transparent stain", quantity: 1, unitPrice: 1180 },
    ],
    taxRate: 8.25,
    payments: [],
    issuedAt: isoDaysAgo(5),
    dueDate: iso(10),
    notes: null,
    createdAt: isoDaysAgo(5),
  },
  {
    id: "inv_3",
    number: "INV-2081",
    customerId: "cust_2",
    estimateId: null,
    title: "Office common-area painting",
    status: "overdue",
    lineItems: [
      { id: "ili_5", description: "Common area + lobby repaint", quantity: 1, unitPrice: 3650 },
    ],
    taxRate: 8.25,
    payments: [
      { id: "pay_2", amount: 1500, method: "check", date: isoDaysAgo(20), reference: "Check #1043" },
    ],
    issuedAt: isoDaysAgo(38),
    dueDate: isoDaysAgo(8),
    notes: "Partial payment received; balance outstanding.",
    createdAt: isoDaysAgo(38),
  },
];

const jobs: Job[] = [
  {
    id: "job_1",
    customerId: "cust_5",
    title: "Deck staining + power wash",
    serviceType: "painting",
    status: "scheduled",
    start: iso(1, 8, 0),
    end: iso(1, 14, 0),
    crewIds: ["crew_1", "crew_2"],
    address: "740 Sunset Ridge, Asheville, NC",
    value: 1420,
    notes: "Bring the wide deck sprayer.",
    estimateId: null,
    createdAt: isoDaysAgo(5),
  },
  {
    id: "job_2",
    customerId: "cust_1",
    title: "Interior repaint — main floor",
    serviceType: "painting",
    status: "in_progress",
    start: iso(0, 8, 0),
    end: iso(0, 17, 0),
    crewIds: ["crew_1", "crew_3"],
    address: "418 Maple Crest Dr, Asheville, NC",
    value: 5150,
    notes: null,
    estimateId: "est_3",
    createdAt: isoDaysAgo(10),
  },
  {
    id: "job_3",
    customerId: "cust_2",
    title: "Office common-area painting",
    serviceType: "painting",
    status: "completed",
    start: iso(-3, 8, 0),
    end: iso(-3, 16, 0),
    crewIds: ["crew_2", "crew_3"],
    address: "92 Birchwood Ln, Asheville, NC",
    value: 3650,
    notes: null,
    estimateId: null,
    createdAt: isoDaysAgo(12),
  },
  {
    id: "job_4",
    customerId: "cust_3",
    title: "Site walkthrough — 6 unit complex",
    serviceType: "painting",
    status: "scheduled",
    start: iso(2, 10, 0),
    end: iso(2, 11, 30),
    crewIds: ["crew_4"],
    address: "1200 Riverside Ave, Hendersonville, NC",
    value: 0,
    notes: "Measure and confirm color selections.",
    estimateId: "est_1",
    createdAt: isoDaysAgo(3),
  },
  {
    id: "job_5",
    customerId: "cust_4",
    title: "Oak removal — hazardous",
    serviceType: "tree_care",
    status: "scheduled",
    start: iso(4, 7, 30),
    end: iso(4, 15, 0),
    crewIds: ["crew_1", "crew_2", "crew_3"],
    address: "57 Oakhurst Rd, Black Mountain, NC",
    value: 3230,
    notes: "Crane arrives 7:00am. Notify neighbor.",
    estimateId: "est_2",
    createdAt: isoDaysAgo(1),
  },
];

const projects: Project[] = [
  {
    id: "proj_1",
    customerId: "cust_2",
    title: "Office Lobby Refresh",
    description:
      "Tired beige lobby transformed into a bright, modern welcome space with " +
      "a feature accent wall.",
    serviceType: "painting",
    beforePhotos: [
      {
        id: "ph_1",
        url: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&q=80",
        caption: "Before — dated finish",
      },
    ],
    afterPhotos: [
      {
        id: "ph_2",
        url: "https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=1200&q=80",
        caption: "After — modern accent wall",
      },
    ],
    isPublic: true,
    shareToken: "smt-lobby-9f3a",
    completedAt: isoDaysAgo(3),
    createdAt: isoDaysAgo(2),
  },
  {
    id: "proj_2",
    customerId: "cust_1",
    title: "Heritage Home Interior",
    description: "Full main-floor interior repaint with low-VOC premium paint.",
    serviceType: "painting",
    beforePhotos: [
      {
        id: "ph_3",
        url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1200&q=80",
        caption: "Before",
      },
    ],
    afterPhotos: [
      {
        id: "ph_4",
        url: "https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=1200&q=80",
        caption: "After",
      },
    ],
    isPublic: false,
    shareToken: "smt-heritage-2b71",
    completedAt: null,
    createdAt: isoDaysAgo(1),
  },
];

const followUps: FollowUp[] = [
  {
    id: "fu_1",
    customerId: "cust_3",
    type: "estimate_reminder",
    status: "scheduled",
    channel: "email",
    subject: "Following up on your painting estimate",
    message:
      "Hi Marisol, just checking in on the exterior repaint estimate (EST-1042) " +
      "we sent over. Happy to answer any questions or adjust the scope. Would " +
      "you like to lock in a start date?",
    dueDate: iso(1, 9, 0),
    relatedId: "est_1",
    createdAt: isoDaysAgo(1),
    sentAt: null,
  },
  {
    id: "fu_2",
    customerId: "cust_2",
    type: "review_request",
    status: "scheduled",
    channel: "email",
    subject: "How did we do?",
    message:
      "Hi Theo, thank you for choosing Summit Pro Services for your office " +
      "painting. If you have a moment, we'd be grateful for a quick Google " +
      "review — it helps a small business like ours a lot!",
    dueDate: iso(0, 16, 0),
    relatedId: "job_3",
    createdAt: isoDaysAgo(1),
    sentAt: null,
  },
  {
    id: "fu_3",
    customerId: "cust_6",
    type: "re_engagement",
    status: "scheduled",
    channel: "email",
    subject: "It's been a while — spring touch-up?",
    message:
      "Hi Walter, it's been a few months since we refreshed your trim. Spring " +
      "is a great time for exterior touch-ups. Want us to swing by for a free " +
      "look?",
    dueDate: iso(3, 10, 0),
    relatedId: null,
    createdAt: isoDaysAgo(1),
    sentAt: null,
  },
  {
    id: "fu_4",
    customerId: "cust_4",
    type: "check_in",
    status: "scheduled",
    channel: "email",
    subject: "Quick question about your tree removal",
    message:
      "Hi Grant, we put together a plan for the hazardous oak removal. Want me " +
      "to walk you through the approach and timing?",
    dueDate: iso(0, 11, 0),
    relatedId: "est_2",
    createdAt: isoDaysAgo(1),
    sentAt: null,
  },
];

/**
 * Empty database used as the initial client state in live (Supabase) mode,
 * before real data is loaded. Keeping this separate from the demo seed ensures
 * live deployments never flash sample data.
 */
export function createEmptyDatabase(): DatabaseShape {
  return {
    settings: {
      businessName: "My Business",
      ownerName: "",
      email: "",
      phone: "",
      primaryService: "other",
      defaultTaxRate: 0,
      plan: "starter",
    },
    crew: [],
    customers: [],
    jobs: [],
    estimates: [],
    invoices: [],
    projects: [],
    followUps: [],
  };
}

/** Build a fresh copy of the demo database. */
export function createSeedDatabase(): DatabaseShape {
  // Deep clone so consumers can mutate freely without touching the source.
  return structuredClone({
    settings,
    crew,
    customers,
    jobs,
    estimates,
    invoices,
    projects,
    followUps,
  });
}
