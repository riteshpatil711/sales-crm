"use server";

import { revalidatePath } from "next/cache";
import { upsertDailyActivity } from "@/lib/data/daily-activity";
import { getCurrentUser } from "@/lib/data/auth";

export async function upsertDailyActivityAction(input: {
  setter_id: string;
  activity_date: string;
  dials_dms_sent: number;
  conversations: number;
}) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not authenticated");

  // Setters can only log their own activity; admins can log for anyone.
  if (user.role !== "admin" && user.id !== input.setter_id) {
    throw new Error("You can only log your own daily activity");
  }

  const row = await upsertDailyActivity(input);
  revalidatePath("/dashboard");
  return row;
}
