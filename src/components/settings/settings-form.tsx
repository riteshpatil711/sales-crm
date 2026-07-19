"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateSettingsAction } from "@/lib/actions/settings";
import type { SettingsRow } from "@/lib/types/database";

export function SettingsForm({ settings }: { settings: SettingsRow }) {
  const [goal, setGoal] = useState(String(settings.revenue_goal_monthly));
  const [commission, setCommission] = useState(String(settings.default_commission_pct));
  const [sources, setSources] = useState(settings.lead_sources.join(", "));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      await updateSettingsAction({
        revenue_goal_monthly: Number(goal) || 0,
        default_commission_pct: Number(commission) || 0,
        lead_sources: sources.split(",").map((s) => s.trim()).filter(Boolean),
      });
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-lg space-y-4 rounded-lg border border-neutral-200 bg-white p-5">
      <div className="space-y-1">
        <Label>Monthly Revenue Goal</Label>
        <Input type="number" value={goal} onChange={(e) => { setGoal(e.target.value); setSaved(false); }} />
      </div>
      <div className="space-y-1">
        <Label>Default Commission %</Label>
        <Input type="number" value={commission} onChange={(e) => { setCommission(e.target.value); setSaved(false); }} />
        <p className="text-xs text-neutral-400">Applied as a starting point on new leads; each lead can still override it.</p>
      </div>
      <div className="space-y-1">
        <Label>Lead Sources</Label>
        <Input value={sources} onChange={(e) => { setSources(e.target.value); setSaved(false); }} />
        <p className="text-xs text-neutral-400">Comma-separated. Shows up as the Source dropdown on every lead card.</p>
      </div>
      <Button onClick={handleSave} disabled={saving}>
        {saving ? "Saving…" : saved ? "Saved ✓" : "Save changes"}
      </Button>
    </div>
  );
}
