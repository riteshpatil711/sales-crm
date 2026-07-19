import { createClient } from "@/lib/supabase/server";
import type { DailyActivityRow } from "@/lib/types/database";

export async function getDailyActivity(): Promise<DailyActivityRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("daily_activity")
    .select("*")
    .order("activity_date", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function upsertDailyActivity(input: {
  setter_id: string;
  activity_date: string;
  dials_dms_sent: number;
  conversations: number;
}) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("daily_activity")
    .upsert(input, { onConflict: "setter_id,activity_date" })
    .select()
    .single();
  if (error) throw error;
  return data;
}
