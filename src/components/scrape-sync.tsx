"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { syncScrape } from "@/app/actions";

/**
 * Manual + automatic ingest trigger for a running scrape. Polls every 20s while
 * the run is in flight (the local path that replaces the prod webhook).
 */
export function ScrapeSync({
  scrapeId,
  status,
}: {
  scrapeId: string;
  status: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const polling = status === "running" || status === "queued";

  async function doSync(silent: boolean) {
    const res = await syncScrape(scrapeId);
    if (!res.ok) {
      if (!silent) toast.error(res.error ?? "Sync failed");
      return;
    }
    if (res.status === "done") {
      if (!silent) toast.success(`Synced — ${res.inserted ?? 0} new leads`);
      router.refresh();
    } else if (res.status === "failed") {
      if (!silent) toast.error("Run failed");
      router.refresh();
    } else if (!silent) {
      toast.info("Still running…");
    }
  }

  useEffect(() => {
    if (!polling) return;
    const id = setInterval(() => doSync(true), 20000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [polling, scrapeId]);

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() => startTransition(() => doSync(false))}
    >
      {pending ? "Syncing…" : "Sync"}
    </Button>
  );
}
