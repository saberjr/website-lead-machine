// ---------------------------------------------------------------------------
// Domain vocabulary for the Website Lead Machine. Kept in sync with the DB
// CHECK constraints (spec §5) and the routing / compliance rules (spec §2, §7).
// ---------------------------------------------------------------------------

// ---- Lead status pipeline ----
export const LEAD_STATUSES = [
  "new",
  "approved",
  "contacted",
  "interested",
  "signed",
  "bad",
  "do_not_contact",
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  approved: "Approved",
  contacted: "Contacted",
  interested: "Interested",
  signed: "Signed",
  bad: "Bad Lead",
  do_not_contact: "Do Not Contact",
};

// Tailwind classes for status badges.
export const STATUS_BADGE: Record<LeadStatus, string> = {
  new: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  approved: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300",
  contacted: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  interested: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  signed: "bg-green-600 text-white",
  bad: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  do_not_contact: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
};

// ---- Lead buckets (spec §3) ----
export const LEAD_BUCKETS = ["no_website", "social_only", "has_website"] as const;
export type LeadBucket = (typeof LEAD_BUCKETS)[number];

export const BUCKET_LABELS: Record<LeadBucket, string> = {
  no_website: "No website",
  social_only: "Social only",
  has_website: "Has website",
};

export const BUCKET_BADGE: Record<LeadBucket, string> = {
  no_website: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  social_only: "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300",
  has_website: "bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
};

// ---- Outreach channels (spec §2) ----
export const CHANNELS = ["email", "dm", "whatsapp", "call"] as const;
export type Channel = (typeof CHANNELS)[number];

export const CHANNEL_LABELS: Record<Channel, string> = {
  email: "Email",
  dm: "DM (FB/IG)",
  whatsapp: "WhatsApp",
  call: "Call",
};

// ---------------------------------------------------------------------------
// Compliance by region (spec §7). Keyed off the lead's `country`.
// `emailDefault` drives whether the email channel is ON by default for that
// market; strict markets default to DM / WhatsApp / call.
// ---------------------------------------------------------------------------
export type Region = "US" | "GCC" | "EU" | "CA";

export interface ComplianceRule {
  region: Region;
  law: string;
  emailDefault: boolean;
  badge: string; // tailwind classes
  note: string;
}

export const COMPLIANCE: Record<Region, ComplianceRule> = {
  US: {
    region: "US",
    law: "CAN-SPAM",
    emailDefault: true,
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
    note: "B2B cold email permitted. Need accurate from/subject, physical address, working opt-out.",
  },
  GCC: {
    region: "GCC",
    law: "GCC (tolerated)",
    emailDefault: true,
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
    note: "B2B outreach broadly tolerated. WhatsApp dominant — lean on it. Include opt-out, keep volume sane.",
  },
  EU: {
    region: "EU",
    law: "GDPR + ePrivacy",
    emailDefault: false,
    badge: "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300",
    note: "Cold B2B email restricted (legitimate-interest basis). Prefer contact-form / social. Germany strict.",
  },
  CA: {
    region: "CA",
    law: "CASL (strict)",
    emailDefault: false,
    badge: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
    note: "One of the strictest regimes. Favor DM / WhatsApp / phone. Email only with implied consent + footer.",
  },
};

// Map a free-text country string to a region. Defaults to EU (conservative).
const COUNTRY_REGION: Record<string, Region> = {
  // GCC
  uae: "GCC", "united arab emirates": "GCC", ae: "GCC",
  ksa: "GCC", "saudi arabia": "GCC", saudi: "GCC", sa: "GCC",
  qatar: "GCC", qa: "GCC", kuwait: "GCC", kw: "GCC",
  bahrain: "GCC", bh: "GCC", oman: "GCC", om: "GCC",
  // US
  usa: "US", "united states": "US", us: "US", "united states of america": "US",
  // Canada
  canada: "CA", ca: "CA",
  // EU / UK
  uk: "EU", "united kingdom": "EU", gb: "EU", england: "EU",
  france: "EU", fr: "EU", germany: "EU", de: "EU",
  spain: "EU", es: "EU", italy: "EU", it: "EU",
  netherlands: "EU", nl: "EU", ireland: "EU", ie: "EU",
};

export function regionForCountry(country: string | null | undefined): Region {
  if (!country) return "EU";
  return COUNTRY_REGION[country.trim().toLowerCase()] ?? "EU";
}

export function complianceForCountry(country: string | null | undefined): ComplianceRule {
  return COMPLIANCE[regionForCountry(country)];
}

// ---------------------------------------------------------------------------
// Scrape form options: target countries -> cities, and business types.
// ---------------------------------------------------------------------------
export const SCRAPE_COUNTRIES = [
  "UAE",
  "Saudi Arabia",
  "Qatar",
  "Kuwait",
  "UK",
  "France",
  "Germany",
  "USA",
  "Canada",
] as const;

export const CITIES_BY_COUNTRY: Record<string, string[]> = {
  UAE: ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Al Ain", "Ras Al Khaimah", "Fujairah"],
  "Saudi Arabia": ["Riyadh", "Jeddah", "Mecca", "Medina", "Dammam", "Khobar", "Tabuk"],
  Qatar: ["Doha", "Al Rayyan", "Al Wakrah", "Al Khor"],
  Kuwait: ["Kuwait City", "Hawalli", "Salmiya", "Al Ahmadi", "Al Jahra", "Farwaniya"],
  UK: ["London", "Manchester", "Birmingham", "Leeds", "Glasgow", "Liverpool", "Edinburgh", "Bristol"],
  France: ["Paris", "Marseille", "Lyon", "Toulouse", "Nice", "Nantes", "Bordeaux"],
  Germany: ["Berlin", "Munich", "Hamburg", "Frankfurt", "Cologne", "Stuttgart", "Düsseldorf"],
  USA: ["New York", "Los Angeles", "Chicago", "Houston", "Phoenix", "Miami", "Dallas", "San Francisco"],
  Canada: ["Toronto", "Vancouver", "Montreal", "Calgary", "Ottawa", "Edmonton"],
};

export const BUSINESS_TYPES = [
  "Restaurant",
  "Cafe",
  "Bakery",
  "Barber shop",
  "Hair salon",
  "Beauty salon",
  "Nail salon",
  "Spa",
  "Gym",
  "Florist",
  "Clothing store",
  "Grocery store",
  "Pharmacy",
  "Dental clinic",
  "Auto repair",
  "Pet store",
] as const;
