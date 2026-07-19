"use client";

import { useDroppable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import { LeadCard } from "@/components/board/lead-card";
import type { LeadWithNames } from "@/lib/data/leads";
import type { LeadStatus } from "@/lib/types/database";

export function Column({
  status,
  title,
  leads,
  onOpenLead,
}: {
  status: LeadStatus;
  title: string;
  leads: LeadWithNames[];
  onOpenLead: (lead: LeadWithNames) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex w-72 shrink-0 flex-col rounded-lg bg-neutral-100 p-2",
        isOver && "bg-neutral-200",
      )}
    >
      <div className="flex items-center justify-between px-1 py-1">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          {title}
        </h2>
        <span className="text-xs text-neutral-400">{leads.length}</span>
      </div>

      <div className="flex flex-1 flex-col gap-2 overflow-y-auto py-1">
        {leads.length === 0 ? (
          <p className="rounded-md border border-dashed border-neutral-300 p-3 text-center text-xs text-neutral-400">
            No leads in {title} yet
          </p>
        ) : (
          leads.map((lead) => (
            <LeadCard key={lead.id} lead={lead} onOpen={onOpenLead} />
          ))
        )}
      </div>
    </div>
  );
}
