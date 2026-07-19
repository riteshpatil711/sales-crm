import { getLeads } from "@/lib/data/leads";
import { getSetters, getClosers } from "@/lib/data/roster";
import { getSettings } from "@/lib/data/settings";
import { KanbanBoard } from "@/components/board/kanban-board";

export default async function BoardPage() {
  const [leads, setters, closers, settings] = await Promise.all([
    getLeads(),
    getSetters(),
    getClosers(),
    getSettings(),
  ]);

  return (
    <div className="flex h-full min-w-0 flex-col">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-neutral-900">Kanban Board</h1>
      </div>
      <KanbanBoard
        initialLeads={leads}
        setters={setters}
        closers={closers}
        sources={settings.lead_sources}
      />
    </div>
  );
}
