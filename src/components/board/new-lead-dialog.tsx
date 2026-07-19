"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus } from "lucide-react";
import type { UserRow } from "@/lib/types/database";

export function NewLeadDialog({
  setters,
  closers,
  sources,
  onCreate,
}: {
  setters: UserRow[];
  closers: UserRow[];
  sources: string[];
  onCreate: (input: {
    lead_name: string;
    company?: string;
    email?: string;
    phone?: string;
    source: string;
    setter_id?: string;
    closer_id?: string;
  }) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [form, setForm] = useState({
    lead_name: "",
    company: "",
    email: "",
    phone: "",
    source: sources[0] ?? "Other",
    setter_id: "",
    closer_id: "",
  });

  async function handleSubmit() {
    if (!form.lead_name.trim()) return;
    setPending(true);
    try {
      await onCreate({
        lead_name: form.lead_name.trim(),
        company: form.company || undefined,
        email: form.email || undefined,
        phone: form.phone || undefined,
        source: form.source,
        setter_id: form.setter_id || undefined,
        closer_id: form.closer_id || undefined,
      });
      setForm({
        lead_name: "",
        company: "",
        email: "",
        phone: "",
        source: sources[0] ?? "Other",
        setter_id: "",
        closer_id: "",
      });
      setOpen(false);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm">
            <Plus className="h-4 w-4" />
            New Lead
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New Lead</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Lead Name</Label>
            <Input
              value={form.lead_name}
              onChange={(e) => setForm({ ...form, lead_name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Company</Label>
              <Input
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Source</Label>
              <Select
                value={form.source}
                onValueChange={(v) => setForm({ ...form, source: v ?? "" })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {sources.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Setter</Label>
              <Select
                value={form.setter_id}
                onValueChange={(v) => setForm({ ...form, setter_id: v ?? "" })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select setter" />
                </SelectTrigger>
                <SelectContent>
                  {setters.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Closer</Label>
              <Select
                value={form.closer_id}
                onValueChange={(v) => setForm({ ...form, closer_id: v ?? "" })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select closer" />
                </SelectTrigger>
                <SelectContent>
                  {closers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={pending || !form.lead_name.trim()}>
            {pending ? "Creating…" : "Create Lead"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
