import type { Tables } from "@/lib/database.types";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrapeSync } from "@/components/scrape-sync";

type Scrape = Tables<"scrapes">;

const STATUS_BADGE: Record<string, string> = {
  done: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  running: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  queued: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  failed: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
};

export function ScrapeHistory({ scrapes }: { scrapes: Scrape[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Recent Scrapes</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {scrapes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No scrapes yet.</p>
        ) : (
          scrapes.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between gap-2 rounded-md border p-3 text-sm"
            >
              <div>
                <div className="font-medium">
                  {s.business_type} · {s.city}, {s.country}
                </div>
                <div className="text-xs text-muted-foreground">
                  {s.no_website_count}/{s.total_found} no-website ·{" "}
                  {s.created_at
                    ? new Date(s.created_at).toLocaleDateString()
                    : ""}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  variant="secondary"
                  className={STATUS_BADGE[s.status ?? "queued"]}
                >
                  {s.status}
                </Badge>
                {(s.status === "running" || s.status === "queued") && (
                  <ScrapeSync scrapeId={s.id} status={s.status} />
                )}
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
