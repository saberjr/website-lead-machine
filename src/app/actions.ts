"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { startActorRun } from "@/lib/apify";
import { ingestScrape, type IngestResult } from "@/lib/ingest";
import { sendLeadEmail, emailConfigured } from "@/lib/email";
import type { Channel, LeadStatus } from "@/lib/constants";

/** Update a lead's pipeline status and/or notes. Used by the lead drawer. */
export async function updateLead(
  id: string,
  fields: { status?: LeadStatus; notes?: string },
) {
  const supabase = await createClient();
  const { error } = await supabase.from("leads").update(fields).eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/");
  return { ok: true };
}

/** Edit a template body (templates editor). */
export async function updateTemplate(id: string, body: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("templates")
    .update({ body })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/");
  return { ok: true };
}

export interface StartScrapeInput {
  businessType: string; // comma-separated
  city: string;
  country: string;
  source: string;
  maxResults: number;
  onlyNoWebsite: boolean;
  includeOutdated: boolean;
}

/**
 * Log a manual outreach touch (WhatsApp / DM / call / copied email) and move
 * the lead to "contacted". This is the human-in-the-loop path — required.
 */
export async function logOutreach(
  leadId: string,
  channel: Channel,
  opts: { template?: string; outcome?: string } = {},
) {
  const supabase = await createClient();
  const { error } = await supabase.from("outreach").insert({
    lead_id: leadId,
    channel,
    template: opts.template ?? null,
    outcome: opts.outcome ?? "sent",
  });
  if (error) return { ok: false, error: error.message };

  await supabase
    .from("leads")
    .update({ status: "contacted" })
    .eq("id", leadId)
    .eq("status", "new"); // don't downgrade further-along leads

  revalidatePath("/");
  return { ok: true };
}

/**
 * Auto-send an email via Resend, log it, and mark the lead contacted.
 * The manual channels stay available regardless — this is the optional
 * auto-send mode. Caller (drawer) warns for strict regions before sending.
 */
export async function sendEmailToLead(
  leadId: string,
  subject: string,
  body: string,
) {
  if (!emailConfigured()) {
    return { ok: false, error: "Email not configured (RESEND_API_KEY / EMAIL_FROM)" };
  }

  const supabase = await createClient();
  const { data: lead, error: leadErr } = await supabase
    .from("leads")
    .select("id, email, business_name")
    .eq("id", leadId)
    .single();

  if (leadErr || !lead) return { ok: false, error: "Lead not found" };
  if (!lead.email) return { ok: false, error: "Lead has no email address" };

  const res = await sendLeadEmail({ to: lead.email, subject, body });
  if (!res.ok) return { ok: false, error: res.error };

  await supabase.from("outreach").insert({
    lead_id: leadId,
    channel: "email",
    outcome: "sent",
  });
  await supabase.from("leads").update({ status: "contacted" }).eq("id", leadId);

  revalidatePath("/");
  return { ok: true, id: res.id };
}

/** Insert a scrape row and kick off the Apify actor run (async). */
export async function startScrape(input: StartScrapeInput) {
  const supabase = await createClient();

  const businessTypes = input.businessType
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (!businessTypes.length || !input.city.trim()) {
    return { ok: false, error: "Business type and city are required" };
  }

  if (input.source !== "apify") {
    return {
      ok: false,
      error: `Source "${input.source}" is not wired yet — use Apify for now.`,
    };
  }

  const { data: scrape, error: insErr } = await supabase
    .from("scrapes")
    .insert({
      source: input.source,
      business_type: businessTypes.join(", "),
      city: input.city.trim(),
      country: input.country,
      max_results: input.maxResults,
      only_no_website: input.onlyNoWebsite,
      include_outdated: input.includeOutdated,
      status: "queued",
    })
    .select()
    .single();

  if (insErr || !scrape) {
    return { ok: false, error: insErr?.message ?? "Could not create scrape" };
  }

  try {
    const run = await startActorRun(
      {
        businessTypes,
        city: input.city.trim(),
        country: input.country,
        maxResults: input.maxResults,
        includeOutdated: input.includeOutdated,
      },
      { scrapeId: scrape.id },
    );

    await supabase
      .from("scrapes")
      .update({ apify_run_id: run.runId, status: "running" })
      .eq("id", scrape.id);

    revalidatePath("/");
    return { ok: true, scrapeId: scrape.id };
  } catch (e) {
    await supabase
      .from("scrapes")
      .update({ status: "failed" })
      .eq("id", scrape.id);
    revalidatePath("/");
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Failed to start Apify run",
    };
  }
}

type SyncResult =
  | { ok: false; error: string }
  | ({ ok: true } & IngestResult);

/** Poll an Apify run and ingest its results if finished (local + manual path). */
export async function syncScrape(scrapeId: string): Promise<SyncResult> {
  const supabase = await createClient();
  const { data: scrape, error } = await supabase
    .from("scrapes")
    .select("*")
    .eq("id", scrapeId)
    .single();

  if (error || !scrape) {
    return { ok: false, error: error?.message ?? "Scrape not found" };
  }

  try {
    const result = await ingestScrape(supabase, scrape);
    revalidatePath("/");
    return { ok: true, ...result };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Ingest failed",
    };
  }
}
