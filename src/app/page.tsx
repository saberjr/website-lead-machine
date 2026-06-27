import { createClient } from "@/lib/supabase/server";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { StatCards, type Stat } from "@/components/stat-cards";
import { LeadsTable } from "@/components/leads-table";
import { ScrapePanel } from "@/components/scrape-panel";
import { ScrapeHistory } from "@/components/scrape-history";
import { TemplatesDialog } from "@/components/templates-dialog";
import { LEAD_STATUSES, STATUS_LABELS } from "@/lib/constants";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: leads }, { data: scrapes }, { data: templates }] =
    await Promise.all([
      supabase
        .from("leads")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
      supabase
        .from("scrapes")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(8),
      supabase.from("templates").select("*").order("name"),
    ]);

  const rows = leads ?? [];
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const isRecent = (d: string | null) =>
    d ? new Date(d).getTime() >= weekAgo : false;

  const stats: Stat[] = [
    {
      key: "total",
      label: "Total Leads",
      value: rows.length,
      delta: rows.filter((l) => isRecent(l.created_at)).length,
    },
    ...LEAD_STATUSES.map((s) => {
      const inStatus = rows.filter((l) => l.status === s);
      return {
        key: s,
        label: STATUS_LABELS[s],
        value: inStatus.length,
        delta: inStatus.filter((l) => isRecent(l.created_at)).length,
      };
    }),
  ];

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Website Lead Machine</h1>
          <p className="text-sm text-muted-foreground">{user?.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <TemplatesDialog templates={templates ?? []} />
          <a
            href="/api/export/leads"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            Export CSV
          </a>
          <form action="/auth/signout" method="post">
            <Button variant="outline" size="sm">
              Sign out
            </Button>
          </form>
        </div>
      </div>

      <StatCards stats={stats} />

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <ScrapePanel />
        <ScrapeHistory scrapes={scrapes ?? []} />
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Leads</h2>
        <LeadsTable leads={rows} templates={templates ?? []} />
      </section>
    </main>
  );
}
