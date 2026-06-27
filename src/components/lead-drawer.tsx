"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { Tables } from "@/lib/database.types";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateLead } from "@/app/actions";
import {
  BUCKET_BADGE,
  BUCKET_LABELS,
  CHANNEL_LABELS,
  LEAD_STATUSES,
  STATUS_LABELS,
  complianceForCountry,
  type LeadBucket,
  type LeadStatus,
} from "@/lib/constants";

type Lead = Tables<"leads">;

export function LeadDrawer({
  lead,
  open,
  onOpenChange,
}: {
  lead: Lead | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [notes, setNotes] = useState(lead?.notes ?? "");

  if (!lead) return null;

  const compliance = complianceForCountry(lead.country);

  function save(fields: { status?: LeadStatus; notes?: string }) {
    if (!lead) return;
    startTransition(async () => {
      const res = await updateLead(lead.id, fields);
      if (res.ok) {
        toast.success("Lead updated");
        router.refresh();
      } else {
        toast.error(res.error ?? "Update failed");
      }
    });
  }

  const waLink = lead.phone
    ? `https://wa.me/${lead.phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
        `Hi ${lead.business_name}, `,
      )}`
    : null;
  const social = lead.facebook_url || lead.instagram_url;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{lead.business_name}</SheetTitle>
          <SheetDescription>
            {[lead.category, lead.city, lead.country]
              .filter(Boolean)
              .join(" · ")}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-5 px-4 pb-8">
          {/* Badges */}
          <div className="flex flex-wrap gap-2">
            {lead.lead_bucket && (
              <Badge
                variant="secondary"
                className={BUCKET_BADGE[lead.lead_bucket as LeadBucket]}
              >
                {BUCKET_LABELS[lead.lead_bucket as LeadBucket]}
              </Badge>
            )}
            {lead.channel && (
              <Badge variant="outline">
                {CHANNEL_LABELS[lead.channel as keyof typeof CHANNEL_LABELS] ??
                  lead.channel}
              </Badge>
            )}
            <Badge variant="secondary" className={compliance.badge}>
              {compliance.law}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">{compliance.note}</p>

          <Separator />

          {/* Fields */}
          <div className="space-y-2 text-sm">
            <Field label="Address" value={lead.address} />
            <Field label="Phone" value={lead.phone} />
            <Field label="Email" value={lead.email} />
            <Field label="Website" value={lead.website} />
            <Field label="Facebook" value={lead.facebook_url} />
            <Field label="Instagram" value={lead.instagram_url} />
            <Field
              label="Rating"
              value={
                lead.rating != null
                  ? `${lead.rating} (${lead.reviews_count ?? 0} reviews)`
                  : null
              }
            />
          </div>

          <Separator />

          {/* Channel actions */}
          <div className="space-y-2">
            <Label>Outreach</Label>
            <div className="flex flex-wrap gap-2">
              {waLink && (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonVariants({ size: "sm", variant: "outline" }))}
                >
                  Open WhatsApp
                </a>
              )}
              {social && (
                <a
                  href={social}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonVariants({ size: "sm", variant: "outline" }))}
                >
                  Open {lead.facebook_url ? "Facebook" : "Instagram"}
                </a>
              )}
              {lead.email && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard.writeText(lead.email!);
                    toast.success("Email copied");
                  }}
                >
                  Copy email
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Templates &amp; one-click copy land in Phase 4.
            </p>
          </div>

          <Separator />

          {/* Status + notes */}
          <div className="space-y-2">
            <Label>Status</Label>
            <Select
              defaultValue={lead.status ?? "new"}
              onValueChange={(v) => v && save({ status: v as LeadStatus })}
              disabled={pending}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LEAD_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              placeholder="Call outcome, follow-up date, …"
            />
            <Button
              size="sm"
              onClick={() => save({ notes })}
              disabled={pending}
            >
              Save notes
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right break-all">{value || "—"}</span>
    </div>
  );
}
