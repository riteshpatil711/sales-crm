"use server";

import { revalidatePath } from "next/cache";
import {
  createLead,
  updateLead,
  moveLeadStatus,
  addLeadActivity,
  getLeadActivities,
} from "@/lib/data/leads";
import { getCurrentUser } from "@/lib/data/auth";
import type { LeadRow, LeadStatus, LeadActivityRow } from "@/lib/types/database";

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not authenticated");
  return user;
}

export async function createLeadAction(input: {
  lead_name: string;
  company?: string | null;
  email?: string | null;
  phone?: string | null;
  source: string;
  setter_id?: string | null;
  closer_id?: string | null;
}) {
  await requireUser();
  const lead = await createLead(input);
  revalidatePath("/board");
  revalidatePath("/leads");
  return lead;
}

export async function updateLeadAction(id: string, patch: Partial<LeadRow>) {
  await requireUser();
  const lead = await updateLead(id, patch);
  revalidatePath("/board");
  revalidatePath("/leads");
  revalidatePath("/dashboard");
  return lead;
}

export async function moveLeadStatusAction(
  id: string,
  status: LeadStatus,
  extra: Partial<LeadRow> = {},
) {
  await requireUser();
  const lead = await moveLeadStatus(id, status, extra);

  await addLeadActivity({
    lead_id: id,
    type: "system",
    body: `Status changed to "${status}"`,
  });

  revalidatePath("/board");
  revalidatePath("/leads");
  revalidatePath("/dashboard");
  revalidatePath("/projection");
  return lead;
}

export async function getLeadActivitiesAction(leadId: string) {
  await requireUser();
  return getLeadActivities(leadId);
}

export async function addLeadActivityAction(input: {
  lead_id: string;
  type: LeadActivityRow["type"];
  body?: string | null;
  occurred_at?: string;
}) {
  const user = await requireUser();
  const activity = await addLeadActivity({ ...input, actor_id: user.id });

  // A logged call/message/meeting is itself the "touch" — no separate
  // Last Touch Date field to keep in sync.
  revalidatePath("/board");
  revalidatePath("/dashboard");
  return activity;
}
