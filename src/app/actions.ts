"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { LeadStatus } from "@/lib/constants";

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
