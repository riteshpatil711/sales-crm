"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { upsertDailyActivityAction } from "@/lib/actions/daily-activity";

export function DailyActivityForm({ setterId }: { setterId: string }) {
  const today = new Date().toISOString().slice(0, 10);
  const [dials, setDials] = useState("");
  const [conversations, setConversations] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSubmit() {
    setSaving(true);
    try {
      await upsertDailyActivityAction({
        setter_id: setterId,
        activity_date: today,
        dials_dms_sent: Number(dials) || 0,
        conversations: Number(conversations) || 0,
      });
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-neutral-900">Log today&apos;s activity</h3>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <Label className="text-xs text-neutral-500">Dials / DMs sent</Label>
          <Input type="number" value={dials} onChange={(e) => { setDials(e.target.value); setSaved(false); }} className="w-32" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-neutral-500">Conversations</Label>
          <Input type="number" value={conversations} onChange={(e) => { setConversations(e.target.value); setSaved(false); }} className="w-32" />
        </div>
        <Button size="sm" onClick={handleSubmit} disabled={saving}>
          {saving ? "Saving…" : saved ? "Saved ✓" : "Save"}
        </Button>
      </div>
    </div>
  );
}
