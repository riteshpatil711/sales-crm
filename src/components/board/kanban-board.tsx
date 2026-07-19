"use client";

import { useState } from "react";
import { DndContext, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { Column } from "@/components/board/column";
import { LeadDetailSheet } from "@/components/board/lead-detail-sheet";
import { NewLeadDialog } from "@/components/board/new-lead-dialog";
import { StatusTransitionDialog } from "@/components/board/status-transition-dialog";
import { STATUS_LABELS } from "@/lib/metrics";
import {
  createLeadAction,
  moveLeadStatusAction,
  updateLeadAction,
} from "@/lib/actions/leads";
import type { LeadWithNames } from "@/lib/data/leads";
import type { LeadRow, LeadStatus, UserRow } from "@/lib/types/database";

const COLUMN_ORDER: LeadStatus[] = [
  "new",
  "proposal",
  "deposit",
  "follow_up_ongoing",
  "meeting_follow_up",
  "won",
  "lost",
];

export function KanbanBoard({
  initialLeads,
  setters,
  closers,
  sources,
}: {
  initialLeads: LeadWithNames[];
  setters: UserRow[];
  closers: UserRow[];
  sources: string[];
}) {
  const [leads, setLeads] = useState(initialLeads);
  const [openLead, setOpenLead] = useState<LeadWithNames | null>(null);
  const [pendingMove, setPendingMove] = useState<{
    leadId: string;
    leadName: string;
    status: "won" | "lost";
  } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  function applyLocalStatus(leadId: string, status: LeadStatus, extra: Partial<LeadRow> = {}) {
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, status, ...extra } : l)),
    );
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;

    const lead = active.data.current?.lead as LeadWithNames | undefined;
    const newStatus = over.id as LeadStatus;
    if (!lead || lead.status === newStatus) return;

    if (newStatus === "lost" || newStatus === "won") {
      setPendingMove({ leadId: lead.id, leadName: lead.lead_name, status: newStatus });
      return;
    }

    applyLocalStatus(lead.id, newStatus);
    await moveLeadStatusAction(lead.id, newStatus);
  }

  async function handleConfirmMove(extra: Partial<LeadRow>) {
    if (!pendingMove) return;
    applyLocalStatus(pendingMove.leadId, pendingMove.status, extra);
    await moveLeadStatusAction(pendingMove.leadId, pendingMove.status, extra);
    setPendingMove(null);
  }

  async function handleCreate(input: Parameters<typeof createLeadAction>[0]) {
    const created = await createLeadAction(input);
    setLeads((prev) => [
      {
        ...created,
        setter_name: setters.find((s) => s.id === created.setter_id)?.name ?? null,
        closer_name: closers.find((c) => c.id === created.closer_id)?.name ?? null,
        last_touch_at: null,
      },
      ...prev,
    ]);
  }

  async function handleSave(id: string, patch: Partial<LeadRow>) {
    const updated = await updateLeadAction(id, patch);
    setLeads((prev) =>
      prev.map((l) => (l.id === id ? { ...l, ...updated } : l)),
    );
    setOpenLead(null);
  }

  return (
    <>
      <div className="mb-3 flex justify-end">
        <NewLeadDialog
          setters={setters}
          closers={closers}
          sources={sources}
          onCreate={handleCreate}
        />
      </div>

      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="flex flex-1 gap-3 overflow-x-auto pb-4">
          {COLUMN_ORDER.map((status) => (
            <Column
              key={status}
              status={status}
              title={STATUS_LABELS[status]}
              leads={leads.filter((l) => l.status === status)}
              onOpenLead={setOpenLead}
            />
          ))}
        </div>
      </DndContext>

      <LeadDetailSheet
        lead={openLead}
        setters={setters}
        closers={closers}
        sources={sources}
        onClose={() => setOpenLead(null)}
        onSave={handleSave}
      />

      <StatusTransitionDialog
        pending={pendingMove}
        onCancel={() => setPendingMove(null)}
        onConfirm={handleConfirmMove}
      />
    </>
  );
}
