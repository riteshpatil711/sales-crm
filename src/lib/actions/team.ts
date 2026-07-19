"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/data/auth";
import type { RepType, UserRole } from "@/lib/types/database";

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    throw new Error("Only admins can manage the team");
  }
  return user;
}

export async function createTeamMemberAction(input: {
  email: string;
  name: string;
  temporaryPassword: string;
  role: UserRole;
  rep_type: RepType | null;
}) {
  await requireAdmin();

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: input.email,
    password: input.temporaryPassword,
    email_confirm: true,
  });
  if (error) throw error;

  const supabase = await createClient();
  const { error: profileError } = await supabase.from("users").insert({
    id: data.user.id,
    email: input.email,
    name: input.name,
    role: input.role,
    rep_type: input.rep_type,
  });
  if (profileError) throw profileError;

  revalidatePath("/settings/team");
}

export async function updateTeamMemberAction(
  id: string,
  patch: { name?: string; role?: UserRole; rep_type?: RepType | null },
) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("users").update(patch).eq("id", id);
  if (error) throw error;
  revalidatePath("/settings/team");
}
