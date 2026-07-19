import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/data/auth";

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    redirect("/board");
  }

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-neutral-900">Settings</h1>
      <div className="mb-4 flex gap-4 border-b border-neutral-200 text-sm">
        <Link href="/settings" className="border-b-2 border-transparent px-1 pb-2 text-neutral-600 hover:border-neutral-300">
          General
        </Link>
        <Link href="/settings/team" className="border-b-2 border-transparent px-1 pb-2 text-neutral-600 hover:border-neutral-300">
          Team
        </Link>
      </div>
      {children}
    </div>
  );
}
