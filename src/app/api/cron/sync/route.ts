import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { ingestScrape } from "@/lib/ingest";

/**
 * Scheduled ingest (Vercel Cron). Polls Apify for any scrape still queued/
 * running and ingests finished ones — the prod counterpart to the local
 * auto-poll. Requires SUPABASE_SERVICE_ROLE_KEY (no user session here).
 *
 * Auth: Vercel adds the `x-vercel-cron` header on scheduled invocations; for
 * manual calls set CRON_SECRET and pass `Authorization: Bearer <secret>`.
 */
export async function GET(request: Request) {
  const isVercelCron = request.headers.has("x-vercel-cron");
  const secret = process.env.CRON_SECRET;
  const authed =
    isVercelCron ||
    (secret && request.headers.get("authorization") === `Bearer ${secret}`);

  if (!authed) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { ok: false, error: "SUPABASE_SERVICE_ROLE_KEY not configured" },
      { status: 200 },
    );
  }

  const supabase = createServiceClient();
  const { data: pending } = await supabase
    .from("scrapes")
    .select("*")
    .in("status", ["queued", "running"]);

  const results: Record<string, unknown>[] = [];
  for (const scrape of pending ?? []) {
    try {
      const r = await ingestScrape(supabase, scrape);
      results.push({ id: scrape.id, ...r });
    } catch (e) {
      results.push({
        id: scrape.id,
        status: "failed",
        error: e instanceof Error ? e.message : "error",
      });
    }
  }

  return NextResponse.json({ ok: true, processed: results.length, results });
}
