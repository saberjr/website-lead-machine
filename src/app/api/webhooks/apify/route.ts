import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { ingestScrape } from "@/lib/ingest";

/**
 * Apify run-completion webhook. Configured only when the app is deployed with a
 * public https URL (see startActorRun). Uses the service-role client to write
 * leads without a user session — requires SUPABASE_SERVICE_ROLE_KEY in env.
 */
export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const scrapeId = searchParams.get("scrapeId");
  if (!scrapeId) {
    return NextResponse.json({ error: "missing scrapeId" }, { status: 400 });
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    // Acknowledge so Apify doesn't retry; ingest can be run later via syncScrape.
    return NextResponse.json(
      { ok: false, error: "SUPABASE_SERVICE_ROLE_KEY not configured" },
      { status: 200 },
    );
  }

  const supabase = createServiceClient();
  const { data: scrape } = await supabase
    .from("scrapes")
    .select("*")
    .eq("id", scrapeId)
    .single();

  if (!scrape) {
    return NextResponse.json({ error: "scrape not found" }, { status: 404 });
  }

  try {
    const result = await ingestScrape(supabase, scrape);
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "ingest failed" },
      { status: 200 },
    );
  }
}
