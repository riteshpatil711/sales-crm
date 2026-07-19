"use client";

import { useEffect, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  computeEarnings,
  MEETING_STATUS_LABELS,
  LOSS_REASON_LABELS,
} from "@/lib/metrics";
import type { LeadWithNames } from "@/lib/data/leads";
import type { LeadActivityRow, LeadRow, UserRow } from "@/lib/types/database";
import { getLeadActivitiesAction, addLeadActivityAction } from "@/lib/actions/leads";

const ACTIVITY_TYPES: LeadActivityRow["type"][] = ["call", "message", "meeting", "note"];

export function LeadDetailSheet({
  lead,
  setters,
  closers,
  sources,
  onClose,
  onSave,
}: {
  lead: LeadWithNames | null;
  setters: UserRow[];
  closers: UserRow[];
  sources: string[];
  onClose: () => void;
  onSave: (id: string, patch: Partial<LeadRow>) => Promise<void>;
}) {
  if (!lead) return null;

  // Keyed by lead.id so switching leads remounts this with fresh state,
  // instead of syncing props into state via an effect.
  return (
    <LeadDetailForm
      key={lead.id}
      lead={lead}
      setters={setters}
      closers={closers}
      sources={sources}
      onClose={onClose}
      onSave={onSave}
    />
  );
}

function LeadDetailForm({
  lead,
  setters,
  closers,
  sources,
  onClose,
  onSave,
}: {
  lead: LeadWithNames;
  setters: UserRow[];
  closers: UserRow[];
  sources: string[];
  onClose: () => void;
  onSave: (id: string, patch: Partial<LeadRow>) => Promise<void>;
}) {
  const [form, setForm] = useState<Partial<LeadRow>>({ ...lead });
  const [activities, setActivities] = useState<LeadActivityRow[]>([]);
  const [newActivityBody, setNewActivityBody] = useState("");
  const [newActivityType, setNewActivityType] =
    useState<LeadActivityRow["type"]>("call");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getLeadActivitiesAction(lead.id).then(setActivities);
  }, [lead.id]);

  function set<K extends keyof LeadRow>(key: K, value: LeadRow[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      await onSave(lead.id, form);
    } finally {
      setSaving(false);
    }
  }

  async function handleAddActivity() {
    if (!newActivityBody.trim()) return;
    const activity = await addLeadActivityAction({
      lead_id: lead.id,
      type: newActivityType,
      body: newActivityBody.trim(),
    });
    setActivities((a) => [activity, ...a]);
    setNewActivityBody("");
  }

  const earnings = computeEarnings(form as LeadRow);

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{lead.lead_name}</SheetTitle>
        </SheetHeader>

        <div className="space-y-6 px-4 pb-24">
          {/* Contact */}
          <Section title="Contact">
            <Field label="Lead Name">
              <Input value={form.lead_name ?? ""} onChange={(e) => set("lead_name", e.target.value)} />
            </Field>
            <Field label="Company">
              <Input value={form.company ?? ""} onChange={(e) => set("company", e.target.value)} />
            </Field>
            <Field label="Email">
              <Input value={form.email ?? ""} onChange={(e) => set("email", e.target.value)} />
            </Field>
            <Field label="Phone">
              <Input value={form.phone ?? ""} onChange={(e) => set("phone", e.target.value)} />
            </Field>
            <Field label="Source">
              <Select value={form.source ?? ""} onValueChange={(v) => set("source", v ?? "")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {sources.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Setter">
              <Select value={form.setter_id ?? ""} onValueChange={(v) => set("setter_id", v)}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  {setters.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Closer">
              <Select value={form.closer_id ?? ""} onValueChange={(v) => set("closer_id", v)}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  {closers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          </Section>

          {/* Dates */}
          <Section title="Dates">
            <Field label="First Contact Date/Time">
              <Input type="datetime-local" value={toLocalInput(form.first_contact_at)} onChange={(e) => set("first_contact_at", fromLocalInput(e.target.value))} />
            </Field>
            <Field label="Date Meeting Booked">
              <Input type="datetime-local" value={toLocalInput(form.date_meeting_booked)} onChange={(e) => set("date_meeting_booked", fromLocalInput(e.target.value))} />
            </Field>
            <Field label="Date of Meeting">
              <Input type="datetime-local" value={toLocalInput(form.date_of_meeting)} onChange={(e) => set("date_of_meeting", fromLocalInput(e.target.value))} />
            </Field>
          </Section>

          {/* Meeting status / call outcome */}
          <Section title="Meeting Status & Call Outcome">
            <Field label="Meeting Status">
              <Select value={form.meeting_status ?? ""} onValueChange={(v) => set("meeting_status", v as LeadRow["meeting_status"])}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  {Object.entries(MEETING_STATUS_LABELS).map(([v, l]) => (
                    <SelectItem key={v} value={v}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Offer Made">
              <Select value={form.offer_made === null || form.offer_made === undefined ? "" : String(form.offer_made)} onValueChange={(v) => set("offer_made", v === "true")}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="true">Yes</SelectItem>
                  <SelectItem value="false">No</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Sale Type">
              <Select value={form.sale_type ?? ""} onValueChange={(v) => set("sale_type", v as LeadRow["sale_type"])}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="one_call">1-Call Sale</SelectItem>
                  <SelectItem value="follow_up">Follow-Up Sale</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            {form.status === "lost" && (
              <Field label="Loss Reason">
                <Select value={form.loss_reason ?? ""} onValueChange={(v) => set("loss_reason", v as LeadRow["loss_reason"])}>
                  <SelectTrigger><SelectValue placeholder="Required" /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(LOSS_REASON_LABELS).map(([v, l]) => (
                      <SelectItem key={v} value={v}>{l}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
          </Section>

          {/* Money */}
          <Section title="Money">
            <Field label="Deposit Amount">
              <Input type="number" value={form.deposit_amount ?? ""} onChange={(e) => set("deposit_amount", numOrNull(e.target.value))} />
            </Field>
            <Field label="Total Deal Value">
              <Input type="number" value={form.total_deal_value ?? ""} onChange={(e) => set("total_deal_value", numOrNull(e.target.value))} />
            </Field>
            <Field label="Cash Collected">
              <Input type="number" value={form.cash_collected ?? ""} onChange={(e) => set("cash_collected", numOrNull(e.target.value))} />
            </Field>
            <Field label="Date Paid In Full">
              <Input type="date" value={form.date_paid_in_full?.slice(0, 10) ?? ""} onChange={(e) => set("date_paid_in_full", e.target.value || null)} />
            </Field>
            <Field label="Refund / Clawback Amount">
              <Input type="number" value={form.refund_amount ?? 0} onChange={(e) => set("refund_amount", Number(e.target.value) || 0)} />
            </Field>
            <Field label="Commission %">
              <Input type="number" value={form.commission_pct ?? ""} onChange={(e) => set("commission_pct", numOrNull(e.target.value))} />
            </Field>
            <div className="rounded-md bg-neutral-100 px-3 py-2 text-sm">
              <span className="text-neutral-500">Earnings (auto): </span>
              <span className="font-medium text-neutral-900">${earnings.toLocaleString()}</span>
            </div>
          </Section>

          {/* Follow-up / activity timeline */}
          <Section title="Follow-Up Tracking">
            <div className="flex gap-2">
              <Select value={newActivityType} onValueChange={(v) => setNewActivityType(v as LeadActivityRow["type"])}>
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ACTIVITY_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
              <Textarea
                placeholder="Log a call, message, meeting, or note…"
                value={newActivityBody}
                onChange={(e) => setNewActivityBody(e.target.value)}
                className="flex-1"
                rows={1}
              />
              <Button size="sm" onClick={handleAddActivity} disabled={!newActivityBody.trim()}>
                Add
              </Button>
            </div>

            <div className="mt-3 space-y-2">
              {activities.length === 0 && (
                <p className="text-xs text-neutral-400">No activity logged yet.</p>
              )}
              {activities.map((a) => (
                <div key={a.id} className="rounded-md border border-neutral-200 p-2 text-xs">
                  <div className="flex justify-between text-neutral-400">
                    <span className="font-medium uppercase text-neutral-500">{a.type}</span>
                    <span>{new Date(a.occurred_at).toLocaleString()}</span>
                  </div>
                  {a.body && <p className="mt-1 text-neutral-700">{a.body}</p>}
                </div>
              ))}
            </div>
          </Section>
        </div>

        <div className="sticky bottom-0 flex justify-end gap-2 border-t border-neutral-200 bg-white px-4 py-3">
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-400">
        {title}
      </h3>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-neutral-500">{label}</Label>
      {children}
    </div>
  );
}

function numOrNull(v: string): number | null {
  return v === "" ? null : Number(v);
}

function toLocalInput(v: string | null | undefined) {
  if (!v) return "";
  const d = new Date(v);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(v: string): string | null {
  return v ? new Date(v).toISOString() : null;
}
