// ---------------------------------------------------------------------------
// Lead classification (spec §3) + channel routing (spec §2, §7).
// Pure functions — used by the Apify ingest path.
// ---------------------------------------------------------------------------

import {
  complianceForCountry,
  type Channel,
  type LeadBucket,
} from "@/lib/constants";

const SOCIAL_RE = /(facebook\.com|instagram\.com|linktr\.ee|wa\.me)/i;

/** Bucket a lead from its `website` field (spec §3). */
export function classifyBucket(website: string | null | undefined): LeadBucket {
  if (!website || !website.trim()) return "no_website";
  if (SOCIAL_RE.test(website)) return "social_only";
  return "has_website";
}

export function hasRealWebsite(website: string | null | undefined): boolean {
  return classifyBucket(website) === "has_website";
}

/**
 * Pick the best reachable channel (spec §2) honoring region defaults (spec §7).
 * Email only when an address exists AND the region defaults email ON
 * (US + GCC). Otherwise fall back to DM → WhatsApp → call.
 */
export function routeChannel(args: {
  email?: string | null;
  facebook_url?: string | null;
  instagram_url?: string | null;
  phone?: string | null;
  country?: string | null;
}): Channel {
  const compliance = complianceForCountry(args.country);
  const hasSocial = Boolean(args.facebook_url || args.instagram_url);

  if (args.email && compliance.emailDefault) return "email";
  if (hasSocial) return "dm";
  if (args.phone) return "whatsapp";
  if (args.email) return "email"; // strict region but email is all we have
  return "call";
}

// ---- Apify (compass/crawler-google-places) item → lead row ----
export interface ApifyPlace {
  title?: string;
  categoryName?: string;
  address?: string;
  city?: string;
  phone?: string;
  phoneUnformatted?: string;
  website?: string | null;
  emails?: string[];
  facebooks?: string[];
  instagrams?: string[];
  totalScore?: number;
  reviewsCount?: number;
}

export interface MappedLead {
  business_name: string;
  category: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  rating: number | null;
  reviews_count: number | null;
  has_website: boolean;
  lead_bucket: LeadBucket;
  channel: Channel;
}

const first = (a?: string[]) => (a && a.length ? a[0] : null);

/** Map one Apify place into a lead row, classified + routed. */
export function mapPlace(
  place: ApifyPlace,
  ctx: { city: string | null; country: string | null },
): MappedLead | null {
  const business_name = place.title?.trim();
  if (!business_name) return null;

  const website = place.website?.trim() || null;
  const bucket = classifyBucket(website);
  // Backfill FB/IG from the website field when that's where the social link
  // lives, so a social-only listing routes to DM (not WhatsApp) and the
  // "Open Facebook/Instagram" action works. WhatsApp is then reserved for
  // leads whose only contact is a phone number.
  const facebook_url =
    first(place.facebooks) ||
    (website && /facebook\.com/i.test(website) ? website : null);
  const instagram_url =
    first(place.instagrams) ||
    (website && /instagram\.com/i.test(website) ? website : null);
  const email = first(place.emails);
  const phone = place.phoneUnformatted || place.phone || null;
  const country = ctx.country;

  return {
    business_name,
    category: place.categoryName ?? null,
    address: place.address ?? null,
    city: place.city ?? ctx.city,
    country,
    phone,
    email,
    website,
    facebook_url,
    instagram_url,
    rating: place.totalScore ?? null,
    reviews_count: place.reviewsCount ?? null,
    has_website: bucket === "has_website",
    lead_bucket: bucket,
    channel: routeChannel({
      email,
      facebook_url,
      instagram_url,
      phone,
      country,
    }),
  };
}

/** Keep buckets per the run config (spec §3): always 1+2, bucket 3 only if opted in. */
export function keepLead(bucket: LeadBucket, includeOutdated: boolean): boolean {
  if (bucket === "has_website") return includeOutdated;
  return true; // no_website + social_only
}
