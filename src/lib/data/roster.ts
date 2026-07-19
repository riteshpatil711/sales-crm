import { createClient } from "@/lib/supabase/server";
import type { UserRow } from "@/lib/types/database";

export async function getRoster(): Promise<UserRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("users").select("*").order("name");
  if (error) throw error;
  return data ?? [];
}

export async function getSetters(): Promise<UserRow[]> {
  return (await getRoster()).filter((u) => u.rep_type === "setter");
}

export async function getClosers(): Promise<UserRow[]> {
  return (await getRoster()).filter((u) => u.rep_type === "closer");
}
