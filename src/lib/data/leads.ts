import { createClient } from "@/lib/supabase/server";
import type { LeadRow, LeadActivityRow, LeadStatus } from "@/lib/types/database";

export interface LeadWithNames extends LeadRow {
  setter_name: string | null;
  closer_name: string | null;
  last_touch_at: string | null;
}

export async function getLeads(): Promise<LeadWithNames[]> {
  const supabase = await createClient();

  const [{ data: leads, error: leadsError }, { data: users }, { data: touches }] =
    await Promise.all([
      supabase.from("leads").select("*").order("date_created", { ascending: false }),
      supabase.from("users").select("id, name"),
      supabase.from("lead_last_touch").select("lead_id, last_touch_at"),
    ]);

  if (leadsError) throw leadsError;

  const nameById = new Map((users ?? []).map((u) => [u.id, u.name]));
  const touchByLead = new Map((touches ?? []).map((t) => [t.lead_id, t.last_touch_at]));

  return (leads ?? []).map((lead) => ({
    ...lead,
    setter_name: lead.setter_id ? nameById.get(lead.setter_id) ?? null : null,
    closer_name: lead.closer_id ? nameById.get(lead.closer_id) ?? null : null,
    last_touch_at: touchByLead.get(lead.id) ?? null,
  }));
}

export async function getLeadActivities(leadId: string): Promise<LeadActivityRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lead_activities")
    .select("*")
    .eq("lead_id", leadId)
    .order("occurred_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createLead(input: {
  lead_name: string;
  company?: string | null;
  email?: string | null;
  phone?: string | null;
  source: string;
  setter_id?: string | null;
  closer_id?: string | null;
}) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("leads").insert(input).select().single();
  if (error) throw error;
  return data;
}

export async function updateLead(id: string, patch: Partial<LeadRow>) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("leads")
    .update(patch)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/**
 * Move a lead to a new status. Callers must pass loss_reason when moving to
 * "lost" (enforced again here even though the DB constraint also checks it,
 * so the caller gets a clear error before hitting Postgres).
 */
export async function moveLeadStatus(
  id: string,
  status: LeadStatus,
  extra: Partial<LeadRow> = {},
) {
  if (status === "lost" && !extra.loss_reason) {
    throw new Error("loss_reason is required when moving a lead to Lost");
  }
  return updateLead(id, { status, ...extra });
}

export async function addLeadActivity(input: {
  lead_id: string;
  type: LeadActivityRow["type"];
  body?: string | null;
  actor_id?: string | null;
  occurred_at?: string;
}) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lead_activities")
    .insert(input)
    .select()
    .single();
  if (error) throw error;
  return data;
}
