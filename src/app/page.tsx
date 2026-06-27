import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Smoke-test the DB wiring: count rows in each core table.
  const [{ count: leads }, { count: scrapes }, { count: templates }] =
    await Promise.all([
      supabase.from("leads").select("*", { count: "exact", head: true }),
      supabase.from("scrapes").select("*", { count: "exact", head: true }),
      supabase.from("templates").select("*", { count: "exact", head: true }),
    ]);

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Website Lead Machine</h1>
          <p className="text-sm text-muted-foreground">{user?.email}</p>
        </div>
        <form action="/auth/signout" method="post">
          <Button variant="outline" size="sm">
            Sign out
          </Button>
        </form>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Phase 1 complete <Badge variant="secondary">scaffold + DB</Badge>
          </CardTitle>
          <CardDescription>
            Next.js 16 · Tailwind v4 · shadcn/ui · Supabase (auth + Postgres).
            Schema live and reachable.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-3 gap-4 text-sm">
          <Stat label="leads" value={leads ?? 0} />
          <Stat label="scrapes" value={scrapes ?? 0} />
          <Stat label="templates" value={templates ?? 0} />
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        Next: Phase 2 — dashboard shell (stat cards, leads table, filters, lead
        drawer) wired to Supabase with seed rows.
      </p>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border p-4">
      <div className="text-2xl font-semibold">{value}</div>
      <div className="text-muted-foreground">{label}</div>
    </div>
  );
}
