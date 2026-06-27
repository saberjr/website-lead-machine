import { createClient } from "@/lib/supabase/server";

const COLUMNS = [
  "business_name",
  "category",
  "address",
  "city",
  "country",
  "phone",
  "email",
  "website",
  "facebook_url",
  "instagram_url",
  "rating",
  "reviews_count",
  "lead_bucket",
  "channel",
  "status",
  "notes",
] as const;

function csvCell(v: unknown): string {
  if (v === null || v === undefined) return "";
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

/** Export leads as CSV. Protected by the auth proxy (logged-in user only). */
export async function GET() {
  const supabase = await createClient();
  const { data: leads, error } = await supabase
    .from("leads")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return new Response(error.message, { status: 500 });
  }

  const header = COLUMNS.join(",");
  const rows = (leads ?? []).map((l) =>
    COLUMNS.map((c) => csvCell((l as Record<string, unknown>)[c])).join(","),
  );
  const csv = [header, ...rows].join("\n");

  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="leads-${date}.csv"`,
    },
  });
}
