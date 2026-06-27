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
import { updateLead, sendEmailToLead, logOutreach } from "@/app/actions";
import {
  BUCKET_BADGE,
  BUCKET_LABELS,
  CHANNEL_LABELS,
  LEAD_STATUSES,
  STATUS_LABELS,
  complianceForCountry,
  type Channel,
  type LeadBucket,
  type LeadStatus,
} from "@/lib/constants";
import { renderForLead, pickTemplateName } from "@/lib/templates";

type Lead = Tables<"leads">;
type Template = Tables<"templates">;

export function LeadDrawer({
  lead,
  templates,
  open,
  onOpenChange,
}: {
  lead: Lead | null;
  templates: Template[];
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [notes, setNotes] = useState(lead?.notes ?? "");
  const [templateName, setTemplateName] = useState(() =>
    lead ? pickTemplateName(lead) : "",
  );
  const [message, setMessage] = useState(() =>
    lead ? renderForLead(lead, templates, pickTemplateName(lead)) : "",
  );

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
        message,
      )}`
    : null;
  const mailtoLink = lead.email
    ? `mailto:${lead.email}?subject=${encodeURIComponent(
        `Quick idea for ${lead.business_name}`,
      )}&body=${encodeURIComponent(message)}`
    : null;
  const social = lead.facebook_url || lead.instagram_url;

  function changeTemplate(name: string) {
    setTemplateName(name);
    if (lead) setMessage(renderForLead(lead, templates, name));
  }

  function copyMessage() {
    navigator.clipboard.writeText(message);
    toast.success("Message copied");
  }

  const subject = `Quick idea for ${lead.business_name}`;

  function sendEmail() {
    if (!lead) return;
    if (
      !compliance.emailDefault &&
      !window.confirm(
        `${compliance.law}: cold email is restricted in this market. Send anyway?`,
      )
    ) {
      return;
    }
    startTransition(async () => {
      const res = await sendEmailToLead(lead.id, subject, message);
      if (res.ok) {
        toast.success("Email sent");
        router.refresh();
      } else {
        toast.error(res.error ?? "Send failed");
      }
    });
  }

  function markContacted() {
    if (!lead) return;
    startTransition(async () => {
      const res = await logOutreach(lead.id, (lead.channel as Channel) ?? "whatsapp");
      if (res.ok) {
        toast.success("Logged — marked contacted");
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to log");
      }
    });
  }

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

          {/* Outreach: template + message + per-channel actions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Outreach</Label>
              {lead.channel && (
                <span className="text-xs text-muted-foreground">
                  Suggested:{" "}
                  {CHANNEL_LABELS[lead.channel as keyof typeof CHANNEL_LABELS] ??
                    lead.channel}
                </span>
              )}
            </div>

            <Select value={templateName} onValueChange={(v) => v && changeTemplate(v)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Template" />
              </SelectTrigger>
              <SelectContent>
                {templates.map((t) => (
                  <SelectItem key={t.id} value={t.name ?? t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={8}
              className="text-sm"
            />

            {/* Manual channels (always available) */}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={copyMessage}>
                Copy message
              </Button>
              {waLink && (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonVariants({ size: "sm", variant: "outline" }))}
                >
                  WhatsApp
                </a>
              )}
              {mailtoLink && (
                <a
                  href={mailtoLink}
                  className={cn(buttonVariants({ size: "sm", variant: "outline" }))}
                >
                  Email draft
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
            </div>

            {/* Auto-send + logging */}
            <div className="flex flex-wrap items-center gap-2">
              {lead.email && (
                <Button size="sm" onClick={sendEmail} disabled={pending}>
                  Send via Resend
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={markContacted}
                disabled={pending}
              >
                Mark contacted
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Manual: copy / WhatsApp / open social, then “Mark contacted”.
              Auto: “Send via Resend” emails + logs in one click
              {compliance.emailDefault ? "" : " (warns first in strict regions)"}.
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
