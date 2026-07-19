"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/data/auth";

export async function updateSettingsAction(patch: {
  revenue_goal_monthly?: number;
  default_commission_pct?: number;
  lead_sources?: string[];
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    throw new Error("Only admins can update settings");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("settings").update(patch).eq("id", true);
  if (error) throw error;

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  revalidatePath("/board");
}
