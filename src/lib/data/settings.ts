import { createClient } from "@/lib/supabase/server";
import type { SettingsRow } from "@/lib/types/database";

export async function getSettings(): Promise<SettingsRow> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("settings").select("*").single();
  if (error) throw error;
  return data;
}
