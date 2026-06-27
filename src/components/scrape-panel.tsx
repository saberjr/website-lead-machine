"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { startScrape } from "@/app/actions";
import {
  BUSINESS_TYPES,
  CITIES_BY_COUNTRY,
  SCRAPE_COUNTRIES,
} from "@/lib/constants";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function ScrapePanel() {
  const [country, setCountry] = useState<string>("UAE");
  const [city, setCity] = useState<string>(CITIES_BY_COUNTRY["UAE"][0]);
  const [types, setTypes] = useState<string[]>(["Restaurant"]);
  const [maxResults, setMaxResults] = useState(120);
  const [onlyNoWebsite, setOnlyNoWebsite] = useState(true);
  const [includeOutdated, setIncludeOutdated] = useState(false);
  const [source, setSource] = useState("apify");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const cities = CITIES_BY_COUNTRY[country] ?? [];

  function changeCountry(c: string) {
    setCountry(c);
    setCity(CITIES_BY_COUNTRY[c]?.[0] ?? ""); // reset city to that country's first
  }

  function toggleType(t: string, checked: boolean) {
    setTypes((prev) =>
      checked ? [...prev, t] : prev.filter((x) => x !== t),
    );
  }

  function start() {
    if (!types.length || !city) {
      toast.error("Pick at least one business type and a city");
      return;
    }
    startTransition(async () => {
      const res = await startScrape({
        businessType: types.join(", "),
        city,
        country,
        source,
        maxResults,
        onlyNoWebsite,
        includeOutdated,
      });
      if (res.ok) {
        toast.success("Scrape started. Results sync when the run finishes.");
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to start scrape");
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Start New Scrape</CardTitle>
        <CardDescription>
          Find local businesses, classify by website bucket, route to a channel.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Business types — checklist */}
        <div className="space-y-2">
          <Label>
            Business type(s){" "}
            <span className="text-muted-foreground">({types.length})</span>
          </Label>
          <div className="grid grid-cols-2 gap-2 rounded-lg border p-3 sm:grid-cols-3">
            {BUSINESS_TYPES.map((t) => {
              const checked = types.includes(t);
              return (
                <label
                  key={t}
                  className="flex cursor-pointer items-center gap-2 text-sm"
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(v) => toggleType(t, Boolean(v))}
                  />
                  {t}
                </label>
              );
            })}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {/* Country */}
          <div className="space-y-1.5">
            <Label>Country</Label>
            <Select value={country} onValueChange={(v) => v && changeCountry(v)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SCRAPE_COUNTRIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* City — depends on country */}
          <div className="space-y-1.5">
            <Label>City</Label>
            <Select value={city} onValueChange={(v) => v && setCity(v)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a city" />
              </SelectTrigger>
              <SelectContent>
                {cities.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Source */}
          <div className="space-y-1.5">
            <Label>Source</Label>
            <Select value={source} onValueChange={(v) => v && setSource(v)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="apify">Apify (free tier)</SelectItem>
                <SelectItem value="nimble">Nimble</SelectItem>
                <SelectItem value="google_places">Google Places</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Max results */}
          <div className="space-y-1.5">
            <Label htmlFor="max">Max results</Label>
            <Input
              id="max"
              type="number"
              value={maxResults}
              onChange={(e) => setMaxResults(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
          <div className="flex items-center gap-2">
            <Switch
              id="onlyno"
              checked={onlyNoWebsite}
              onCheckedChange={setOnlyNoWebsite}
            />
            <Label htmlFor="onlyno" className="font-normal">
              Only no-website
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="outdated"
              checked={includeOutdated}
              onCheckedChange={setIncludeOutdated}
            />
            <Label htmlFor="outdated" className="font-normal">
              Include outdated websites
            </Label>
          </div>
        </div>

        <Button onClick={start} disabled={pending} className="w-full sm:w-auto">
          {pending ? "Starting…" : "Start scrape"}
        </Button>
      </CardContent>
    </Card>
  );
}
