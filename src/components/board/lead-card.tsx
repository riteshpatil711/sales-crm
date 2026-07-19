"use client";

import { useDraggable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import { getLeadFlags, isLeaking, MEETING_STATUS_LABELS } from "@/lib/metrics";
import type { LeadWithNames } from "@/lib/data/leads";
import { Badge } from "@/components/ui/badge";

function initials(name: string | null) {
  if (!name) return "—";
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function daysAgoLabel(dateStr: string | null) {
  if (!dateStr) return "No touch logged";
  const days = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86_400_000);
  if (days <= 0) return "Touched today";
  return `${days}d since touch`;
}

export function LeadCard({
  lead,
  onOpen,
}: {
  lead: LeadWithNames;
  onOpen: (lead: LeadWithNames) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: lead.id,
    data: { lead },
  });

  const flags = getLeadFlags(lead, lead.last_touch_at);
  const leaking = isLeaking(flags);

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={() => onOpen(lead)}
      className={cn(
        "cursor-pointer rounded-lg border bg-white p-3 text-sm shadow-sm transition-shadow hover:shadow-md",
        leaking ? "border-red-300" : "border-neutral-200",
        isDragging && "opacity-50",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="truncate font-medium text-neutral-900">{lead.lead_name}</p>
        {leaking && (
          <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" title="Leak flag" />
        )}
      </div>
      <p className="truncate text-xs text-neutral-500">
        {lead.company || "—"} · {lead.source}
      </p>
      {(lead.email || lead.phone) && (
        <p className="truncate text-xs text-neutral-400">
          {[lead.email, lead.phone].filter(Boolean).join(" · ")}
        </p>
      )}

      {lead.meeting_status && (
        <Badge variant="secondary" className="mt-2 text-[10px]">
          Meeting: {MEETING_STATUS_LABELS[lead.meeting_status]}
        </Badge>
      )}

      {(lead.deposit_amount || lead.total_deal_value) && (
        <p className="mt-2 text-xs text-neutral-700">
          {lead.deposit_amount ? `Deposit $${lead.deposit_amount.toLocaleString()}` : ""}
          {lead.deposit_amount && lead.total_deal_value ? " / " : ""}
          {lead.total_deal_value ? `$${lead.total_deal_value.toLocaleString()}` : ""}
        </p>
      )}

      <div className="mt-2 flex items-center justify-between text-[11px] text-neutral-500">
        <span>
          {initials(lead.setter_name)} → {initials(lead.closer_name)}
        </span>
        <span className={cn(flags.followUpAging && "font-medium text-red-600")}>
          {daysAgoLabel(lead.last_touch_at)}
        </span>
      </div>
    </div>
  );
}
