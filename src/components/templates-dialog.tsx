"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { Tables } from "@/lib/database.types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateTemplate } from "@/app/actions";

type Template = Tables<"templates">;

export function TemplatesDialog({ templates }: { templates: Template[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selectedName, setSelectedName] = useState(templates[0]?.name ?? "");
  const selected =
    templates.find((t) => t.name === selectedName) ?? templates[0];
  const [body, setBody] = useState(selected?.body ?? "");

  function pick(name: string) {
    setSelectedName(name);
    const t = templates.find((x) => x.name === name);
    setBody(t?.body ?? "");
  }

  function save() {
    if (!selected) return;
    startTransition(async () => {
      const res = await updateTemplate(selected.id, body);
      if (res.ok) {
        toast.success("Template saved");
        router.refresh();
      } else {
        toast.error(res.error ?? "Save failed");
      }
    });
  }

  if (!templates.length) return null;

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm">
            Templates
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Outreach templates</DialogTitle>
          <DialogDescription>
            Placeholders: [Business Name], [City], [Category], [Website],
            [Your Name].
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <Select value={selectedName} onValueChange={(v) => v && pick(v)}>
            <SelectTrigger className="w-full">
              <SelectValue />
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
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={14}
            className="text-sm"
          />

          <div className="flex justify-end">
            <Button onClick={save} disabled={pending}>
              {pending ? "Saving…" : "Save template"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
