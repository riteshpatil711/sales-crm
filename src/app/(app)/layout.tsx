import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/data/auth";
import { AppNav } from "@/components/app-nav";
import { Settings as SettingsIcon } from "lucide-react";
import Link from "next/link";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const isAdmin = user.role === "admin";

  return (
    <div className="flex min-h-screen bg-neutral-50">
      <AppNav userName={user.name} isAdmin={isAdmin} />

      <div className="min-w-0 flex-1 pb-16 md:pb-0">
        {/* Mobile top bar (admin settings only, since it's low-frequency) */}
        {isAdmin && (
          <div className="flex items-center justify-end border-b border-neutral-200 bg-white px-4 py-3 md:hidden">
            <Link href="/settings" className="text-neutral-600">
              <SettingsIcon className="h-5 w-5" />
            </Link>
          </div>
        )}
        <main className="mx-auto max-w-7xl min-w-0 px-4 py-6 md:px-8">{children}</main>
      </div>
    </div>
  );
}
