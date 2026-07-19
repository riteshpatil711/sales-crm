"use client";

import { useMemo, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { LeadDetailSheet } from "@/components/board/lead-detail-sheet";
import { updateLeadAction } from "@/lib/actions/leads";
import { STATUS_LABELS, getLeadFlags, isLeaking } from "@/lib/metrics";
import { cn } from "@/lib/utils";
import type { LeadWithNames } from "@/lib/data/leads";
import type { LeadRow, LeadStatus, UserRow } from "@/lib/types/database";

type SortKey = "date_created" | "lead_name" | "total_deal_value" | "last_touch_at";

export function LeadLogTable({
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
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<LeadStatus | "all">("all");
  const [repFilter, setRepFilter] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("date_created");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [openLead, setOpenLead] = useState<LeadWithNames | null>(null);

  const filtered = useMemo(() => {
    let result = leads;

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (l) =>
          l.lead_name.toLowerCase().includes(q) ||
          l.company?.toLowerCase().includes(q) ||
          l.email?.toLowerCase().includes(q),
      );
    }
    if (statusFilter !== "all") {
      result = result.filter((l) => l.status === statusFilter);
    }
    if (repFilter !== "all") {
      result = result.filter(
        (l) => l.setter_id === repFilter || l.closer_id === repFilter,
      );
    }
    if (sourceFilter !== "all") {
      result = result.filter((l) => l.source === sourceFilter);
    }

    return [...result].sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      const av = a[sortKey] ?? "";
      const bv = b[sortKey] ?? "";
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
      return 0;
    });
  }, [leads, search, statusFilter, repFilter, sourceFilter, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  async function handleSave(id: string, patch: Partial<LeadRow>) {
    const updated = await updateLeadAction(id, patch);
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...updated } : l)));
    setOpenLead(null);
  }

  const allReps = [...setters, ...closers];

  return (
    <>
      <div className="mb-3 flex flex-wrap gap-2">
        <Input
          placeholder="Search name, company, email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-56"
        />
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as LeadStatus | "all")}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {Object.entries(STATUS_LABELS).map(([v, l]) => (
              <SelectItem key={v} value={v}>{l}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={repFilter} onValueChange={(v) => setRepFilter(v ?? "all")}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All reps</SelectItem>
            {allReps.map((r) => (
              <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sourceFilter} onValueChange={(v) => setSourceFilter(v ?? "all")}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sources</SelectItem>
            {sources.map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <SortableHead label="Lead" sortKey="lead_name" current={sortKey} dir={sortDir} onSort={toggleSort} />
              <TableHead>Status</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Setter → Closer</TableHead>
              <TableHead>Meeting</TableHead>
              <SortableHead label="Deal Value" sortKey="total_deal_value" current={sortKey} dir={sortDir} onSort={toggleSort} />
              <SortableHead label="Last Touch" sortKey="last_touch_at" current={sortKey} dir={sortDir} onSort={toggleSort} />
              <SortableHead label="Created" sortKey="date_created" current={sortKey} dir={sortDir} onSort={toggleSort} />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-sm text-neutral-400">
                  No leads match these filters.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((lead) => {
              const flags = getLeadFlags(lead, lead.last_touch_at);
              const leaking = isLeaking(flags);
              return (
                <TableRow
                  key={lead.id}
                  className={cn("cursor-pointer", leaking && "bg-red-50")}
                  onClick={() => setOpenLead(lead)}
                >
                  <TableCell>
                    <div className="font-medium text-neutral-900">{lead.lead_name}</div>
                    <div className="text-xs text-neutral-500">{lead.company}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{STATUS_LABELS[lead.status]}</Badge>
                  </TableCell>
                  <TableCell className="text-sm text-neutral-600">{lead.source}</TableCell>
                  <TableCell className="text-sm text-neutral-600">
                    {lead.setter_name ?? "—"} → {lead.closer_name ?? "—"}
                  </TableCell>
                  <TableCell className="text-sm text-neutral-600">
                    {lead.meeting_status ?? "—"}
                  </TableCell>
                  <TableCell className="text-sm text-neutral-600">
                    {lead.total_deal_value ? `$${lead.total_deal_value.toLocaleString()}` : "—"}
                  </TableCell>
                  <TableCell className="text-sm text-neutral-600">
                    {lead.last_touch_at ? new Date(lead.last_touch_at).toLocaleDateString() : "—"}
                  </TableCell>
                  <TableCell className="text-sm text-neutral-600">
                    {new Date(lead.date_created).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <LeadDetailSheet
        lead={openLead}
        setters={setters}
        closers={closers}
        sources={sources}
        onClose={() => setOpenLead(null)}
        onSave={handleSave}
      />
    </>
  );
}

function SortableHead({
  label,
  sortKey,
  current,
  dir,
  onSort,
}: {
  label: string;
  sortKey: SortKey;
  current: SortKey;
  dir: "asc" | "desc";
  onSort: (key: SortKey) => void;
}) {
  const active = current === sortKey;
  return (
    <TableHead
      className="cursor-pointer select-none"
      onClick={() => onSort(sortKey)}
    >
      {label}
      {active && (dir === "asc" ? " ↑" : " ↓")}
    </TableHead>
  );
}
