import { getLeads } from "@/lib/data/leads";
import { getSetters, getClosers } from "@/lib/data/roster";
import { getSettings } from "@/lib/data/settings";
import { LeadLogTable } from "@/components/leads/lead-log-table";

export default async function LeadsPage() {
  const [leads, setters, closers, settings] = await Promise.all([
    getLeads(),
    getSetters(),
    getClosers(),
    getSettings(),
  ]);

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-neutral-900">Lead Log</h1>
      <LeadLogTable
        initialLeads={leads}
        setters={setters}
        closers={closers}
        sources={settings.lead_sources}
      />
    </div>
  );
}
