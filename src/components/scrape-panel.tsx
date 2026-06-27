"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { startScrape } from "@/app/actions";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const COUNTRIES = [
  "UAE",
  "Saudi Arabia",
  "Qatar",
  "Kuwait",
  "UK",
  "France",
  "Germany",
  "USA",
  "Canada",
];

export function ScrapePanel() {
  const [businessType, setBusinessType] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("UAE");
  const [maxResults, setMaxResults] = useState(120);
  const [onlyNoWebsite, setOnlyNoWebsite] = useState(true);
  const [includeOutdated, setIncludeOutdated] = useState(false);
  const [source, setSource] = useState("apify");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function start() {
    if (!businessType || !city) {
      toast.error("Business type and city are required");
      return;
    }
    startTransition(async () => {
      const res = await startScrape({
        businessType,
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
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="btype">Business type(s)</Label>
            <Input
              id="btype"
              placeholder="restaurants, cafes, salons"
              value={businessType}
              onChange={(e) => setBusinessType(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="city">City</Label>
            <Input
              id="city"
              placeholder="Dubai"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Country</Label>
            <Select value={country} onValueChange={(v) => v && setCountry(v)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COUNTRIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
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
