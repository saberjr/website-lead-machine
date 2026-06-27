"use client";

import { useMemo, useState } from "react";
import type { Tables } from "@/lib/database.types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LeadDrawer } from "@/components/lead-drawer";
import {
  BUCKET_BADGE,
  BUCKET_LABELS,
  CHANNEL_LABELS,
  LEAD_STATUSES,
  STATUS_BADGE,
  STATUS_LABELS,
  type LeadBucket,
  type LeadStatus,
} from "@/lib/constants";

type Lead = Tables<"leads">;
type Template = Tables<"templates">;

const TABS: { key: LeadStatus | "all"; label: string }[] = [
  { key: "all", label: "All" },
  ...LEAD_STATUSES.map((s) => ({ key: s, label: STATUS_LABELS[s] })),
];

export function LeadsTable({
  leads,
  templates,
}: {
  leads: Lead[];
  templates: Template[];
}) {
  const [tab, setTab] = useState<LeadStatus | "all">("all");
  const [country, setCountry] = useState<string>("all");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Lead | null>(null);
  const [open, setOpen] = useState(false);

  const countries = useMemo(
    () =>
      Array.from(new Set(leads.map((l) => l.country).filter(Boolean))) as string[],
    [leads],
  );

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: leads.length };
    for (const s of LEAD_STATUSES) c[s] = 0;
    for (const l of leads) if (l.status) c[l.status] = (c[l.status] ?? 0) + 1;
    return c;
  }, [leads]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return leads.filter((l) => {
      if (tab !== "all" && l.status !== tab) return false;
      if (country !== "all" && l.country !== country) return false;
      if (needle) {
        const hay = `${l.business_name} ${l.city ?? ""} ${l.category ?? ""}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [leads, tab, country, q]);

  function openLead(l: Lead) {
    setSelected(l);
    setOpen(true);
  }

  return (
    <div className="space-y-3">
      {/* Status tabs */}
      <div className="flex flex-wrap gap-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full px-3 py-1 text-sm transition-colors ${
              tab === t.key
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/70"
            }`}
          >
            {t.label}
            <span className="ml-1.5 tabular-nums opacity-70">
              {counts[t.key] ?? 0}
            </span>
          </button>
        ))}
      </div>

      {/* Country + search */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Select value={country} onValueChange={(v) => setCountry(v ?? "all")}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Country" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All countries</SelectItem>
            {countries.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          placeholder="Search name, city, category…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="sm:max-w-xs"
        />
      </div>

      {/* Table */}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Business</TableHead>
              <TableHead className="hidden md:table-cell">Location</TableHead>
              <TableHead>Bucket</TableHead>
              <TableHead className="hidden sm:table-cell">Channel</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="py-10 text-center text-muted-foreground"
                >
                  No leads match these filters.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((l) => (
                <TableRow
                  key={l.id}
                  onClick={() => openLead(l)}
                  className="cursor-pointer"
                >
                  <TableCell className="font-medium">
                    {l.business_name}
                    <div className="text-xs text-muted-foreground md:hidden">
                      {[l.city, l.country].filter(Boolean).join(", ")}
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">
                    {[l.city, l.country].filter(Boolean).join(", ")}
                  </TableCell>
                  <TableCell>
                    {l.lead_bucket && (
                      <Badge
                        variant="secondary"
                        className={BUCKET_BADGE[l.lead_bucket as LeadBucket]}
                      >
                        {BUCKET_LABELS[l.lead_bucket as LeadBucket]}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
                    {l.channel
                      ? CHANNEL_LABELS[l.channel as keyof typeof CHANNEL_LABELS]
                      : "—"}
                  </TableCell>
                  <TableCell>
                    {l.status && (
                      <Badge
                        variant="secondary"
                        className={STATUS_BADGE[l.status as LeadStatus]}
                      >
                        {STATUS_LABELS[l.status as LeadStatus]}
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <LeadDrawer
        key={selected?.id}
        lead={selected}
        templates={templates}
        open={open}
        onOpenChange={setOpen}
      />
    </div>
  );
}
