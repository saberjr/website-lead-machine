import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/lib/database.types";
import { getRun, listDatasetItems } from "@/lib/apify";
import { keepLead, mapPlace, type ApifyPlace } from "@/lib/classify";

type DB = SupabaseClient<Database>;
type Scrape = Tables<"scrapes">;

export interface IngestResult {
  status: "done" | "running" | "failed";
  inserted?: number;
  total?: number;
  message?: string;
}

// Apify run status -> our scrape status
function mapStatus(apifyStatus?: string): "done" | "running" | "failed" {
  if (apifyStatus === "SUCCEEDED") return "done";
  if (["FAILED", "ABORTED", "TIMED-OUT", "TIMED_OUT"].includes(apifyStatus ?? ""))
    return "failed";
  return "running";
}

/**
 * Pull an Apify run's results, classify + route + dedupe, and write leads.
 * Shared by the webhook route and the manual sync action. Idempotent: reruns
 * insert only new (business_name, address) pairs and never overwrite existing
 * rows (so do_not_contact / edited statuses are preserved — spec §6).
 */
export async function ingestScrape(
  supabase: DB,
  scrape: Scrape,
): Promise<IngestResult> {
  if (!scrape.apify_run_id) {
    return { status: "failed", message: "no apify_run_id" };
  }

  const run = await getRun(scrape.apify_run_id);
  const status = mapStatus(run?.status);

  if (status === "running") {
    return { status: "running" };
  }

  if (status === "failed" || !run?.defaultDatasetId) {
    await supabase.from("scrapes").update({ status: "failed" }).eq("id", scrape.id);
    return { status: "failed", message: run?.status ?? "no dataset" };
  }

  const items = (await listDatasetItems(run.defaultDatasetId)) as ApifyPlace[];

  const ctx = { city: scrape.city, country: scrape.country };
  const includeOutdated = scrape.include_outdated ?? false;

  const rows = items
    .map((it) => mapPlace(it, ctx))
    .filter((l): l is NonNullable<typeof l> => l !== null)
    .filter((l) => keepLead(l.lead_bucket, includeOutdated))
    .map((l) => ({ ...l, scrape_id: scrape.id }));

  // Dedupe within this batch on (business_name, address) before upsert.
  const seen = new Set<string>();
  const deduped = rows.filter((l) => {
    const key = `${l.business_name}||${l.address ?? ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  let inserted = 0;
  if (deduped.length) {
    const { error, count } = await supabase
      .from("leads")
      .upsert(deduped, {
        onConflict: "business_name,address",
        ignoreDuplicates: true,
        count: "exact",
      });
    if (error) {
      await supabase.from("scrapes").update({ status: "failed" }).eq("id", scrape.id);
      return { status: "failed", message: error.message };
    }
    inserted = count ?? 0;
  }

  const noWebsiteCount = deduped.filter(
    (l) => l.lead_bucket === "no_website",
  ).length;

  await supabase
    .from("scrapes")
    .update({
      status: "done",
      total_found: items.length,
      no_website_count: noWebsiteCount,
    })
    .eq("id", scrape.id);

  return { status: "done", inserted, total: items.length };
}
