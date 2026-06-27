import "server-only";
import { ApifyClient } from "apify-client";

export const ACTOR_ID =
  process.env.APIFY_ACTOR_ID || "compass/crawler-google-places";

export function getApifyClient() {
  const token = process.env.APIFY_TOKEN;
  if (!token) throw new Error("APIFY_TOKEN is not set");
  return new ApifyClient({ token });
}

export interface ScrapeInput {
  businessTypes: string[]; // e.g. ["restaurants", "cafes"]
  city: string;
  country: string;
  maxResults: number;
  includeOutdated: boolean;
}

/** Build the actor input for compass/crawler-google-places. */
export function buildActorInput(input: ScrapeInput) {
  return {
    searchStringsArray: input.businessTypes,
    locationQuery: `${input.city}, ${input.country}`,
    maxCrawledPlacesPerSearch: input.maxResults,
    language: "en",
    // Contact enrichment (emails) costs extra per 1k and only works by
    // visiting a real site — useless for the no-website segment. Keep OFF to
    // stay on the free tier (decision: enrich only when scaling).
    scrapeContacts: false,
  };
}

/**
 * Start the actor asynchronously. Attaches a completion webhook only when the
 * app URL is publicly reachable (https); locally we ingest via polling instead.
 */
export async function startActorRun(
  input: ScrapeInput,
  opts: { scrapeId: string },
) {
  const client = getApifyClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
  const webhooks =
    appUrl.startsWith("https://")
      ? [
          {
            eventTypes: [
              "ACTOR.RUN.SUCCEEDED",
              "ACTOR.RUN.FAILED",
              "ACTOR.RUN.ABORTED",
              "ACTOR.RUN.TIMED_OUT",
            ] as const,
            requestUrl: `${appUrl}/api/webhooks/apify?scrapeId=${opts.scrapeId}`,
          },
        ]
      : undefined;

  const run = await client
    .actor(ACTOR_ID)
    .start(buildActorInput(input), webhooks ? { webhooks } : undefined);

  return { runId: run.id, datasetId: run.defaultDatasetId, status: run.status };
}

export async function getRun(runId: string) {
  return getApifyClient().run(runId).get();
}

export async function listDatasetItems(datasetId: string) {
  const { items } = await getApifyClient().dataset(datasetId).listItems();
  return items as Record<string, unknown>[];
}
