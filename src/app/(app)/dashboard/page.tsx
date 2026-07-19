import { getLeads } from "@/lib/data/leads";
import { getSetters, getClosers } from "@/lib/data/roster";
import { getSettings } from "@/lib/data/settings";
import { getDailyActivity } from "@/lib/data/daily-activity";
import { getCurrentUser } from "@/lib/data/auth";
import { DashboardView } from "@/components/dashboard/dashboard-view";

export default async function DashboardPage() {
  const [leads, setters, closers, settings, dailyActivity, currentUser] = await Promise.all([
    getLeads(),
    getSetters(),
    getClosers(),
    getSettings(),
    getDailyActivity(),
    getCurrentUser(),
  ]);

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-neutral-900">Visibility Dashboard</h1>
      <DashboardView
        leads={leads}
        setters={setters}
        closers={closers}
        settings={settings}
        dailyActivity={dailyActivity}
        currentUser={currentUser}
      />
    </div>
  );
}
