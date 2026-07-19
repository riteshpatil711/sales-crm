"use client";

import { useMemo, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  applyFilters,
  computeSetterMetrics,
  computeCloserMetrics,
  computeMoneyMetrics,
  computeCommissionsByRep,
  type DashboardFilters,
} from "@/lib/dashboard-metrics";
import { LOSS_REASON_LABELS } from "@/lib/metrics";
import { StatTile, WidgetCard, EmptyState, fmtPct, fmtNum, fmtMoney } from "@/components/dashboard/widgets";
import { DailyActivityForm } from "@/components/dashboard/daily-activity-form";
import type { LeadWithNames } from "@/lib/data/leads";
import type { DailyActivityRow, SettingsRow, UserRow } from "@/lib/types/database";

const PIE_COLORS = ["#0071e3", "#ff9f0a", "#34c759", "#ff3b30", "#af52de", "#8e8e93"];

export function DashboardView({
  leads,
  setters,
  closers,
  settings,
  dailyActivity,
  currentUser,
}: {
  leads: LeadWithNames[];
  setters: UserRow[];
  closers: UserRow[];
  settings: SettingsRow;
  dailyActivity: DailyActivityRow[];
  currentUser: UserRow | null;
}) {
  const [filters, setFilters] = useState<DashboardFilters>({});
  const allReps = [...setters, ...closers];

  const scoped = useMemo(() => applyFilters(leads, filters), [leads, filters]);

  const money = useMemo(
    () => computeMoneyMetrics(scoped, settings.revenue_goal_monthly),
    [scoped, settings.revenue_goal_monthly],
  );
  const overallSetter = useMemo(() => computeSetterMetrics(scoped, dailyActivity), [scoped, dailyActivity]);
  const overallCloser = useMemo(() => computeCloserMetrics(scoped), [scoped]);
  const commissions = useMemo(() => computeCommissionsByRep(scoped), [scoped]);

  const closerCloseRates = closers.map((c) => ({
    name: c.name,
    closeRate: computeCloserMetrics(scoped, c.id).closeRatePct ?? 0,
  }));

  const lossReasonData = Object.entries(overallCloser.lossReasonCounts).map(([reason, count]) => ({
    name: LOSS_REASON_LABELS[reason] ?? reason,
    value: count,
  }));

  const setterShowUpRates = setters.map((s) => ({
    name: s.name,
    showUp: computeSetterMetrics(scoped, dailyActivity, s.id).showUpRatePct ?? 0,
  }));

  return (
    <div className="space-y-6">
      {/* Global filter bar */}
      <div className="flex flex-wrap gap-2">
        <Select
          value={filters.repId ?? "all"}
          onValueChange={(v) => setFilters((f) => ({ ...f, repId: v === "all" || !v ? undefined : v }))}
        >
          <SelectTrigger className="w-40"><SelectValue placeholder="All reps" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All reps</SelectItem>
            {allReps.map((r) => (
              <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={filters.source ?? "all"}
          onValueChange={(v) => setFilters((f) => ({ ...f, source: v === "all" || !v ? undefined : v }))}
        >
          <SelectTrigger className="w-40"><SelectValue placeholder="All sources" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sources</SelectItem>
            {settings.lead_sources.map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <input
          type="date"
          className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm"
          value={filters.dateFrom ?? ""}
          onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value || undefined }))}
        />
        <span className="self-center text-xs text-neutral-400">to</span>
        <input
          type="date"
          className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm"
          value={filters.dateTo ?? ""}
          onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value || undefined }))}
        />
      </div>

      {/* Overview */}
      <section>
        <SectionLabel>Overview</SectionLabel>
        <div className="flex flex-wrap gap-3">
          <StatTile
            label="Revenue Goal"
            value={`${fmtPct(money.goalCompletionPct)} (${fmtMoney(money.netRevenue)} / ${fmtMoney(money.revenueGoal)})`}
          />
          <StatTile label="Deals Won" value={String(money.totalSales)} />
          <StatTile
            label="Follow-Ups Aging 7d+"
            value={String(overallCloser.followUpAgingCount)}
            alert={overallCloser.followUpAgingCount > 0}
          />
        </div>
      </section>

      {/* Setters */}
      <section className="space-y-3">
        <SectionLabel>Setters</SectionLabel>

        {currentUser?.rep_type === "setter" && <DailyActivityForm setterId={currentUser.id} />}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <WidgetCard title="Show-Up Rate by Setter" chip="Selected range">
            {setterShowUpRates.length === 0 ? (
              <EmptyState label="No setters on the roster yet." />
            ) : (
              <ResponsiveContainer width="100%" height={Math.max(120, setterShowUpRates.length * 36)}>
                <BarChart data={setterShowUpRates} layout="vertical" margin={{ left: 16 }}>
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => `${Number(v).toFixed(1)}%`} />
                  <Bar dataKey="showUp" fill="#0071e3" radius={4} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </WidgetCard>

          <WidgetCard title="Activity & Speed">
            <dl className="grid grid-cols-2 gap-y-2 text-sm">
              <Metric label="Dials/DMs Sent" value={String(overallSetter.dialsDms)} />
              <Metric label="Conversations" value={String(overallSetter.conversations)} />
              <Metric label="Conv. → Booked %" value={fmtPct(overallSetter.conversationsToBookedPct)} />
              <Metric label="Speed to Lead" value={overallSetter.speedToLeadMinutes === null ? "—" : `${fmtNum(overallSetter.speedToLeadMinutes)} min`} />
              <Metric label="Booking Lag" value={overallSetter.bookingLagDays === null ? "—" : `${fmtNum(overallSetter.bookingLagDays)} days`} alert={(overallSetter.bookingLagDays ?? 0) > 4} />
              <Metric label="DQ Rate" value={fmtPct(overallSetter.dqRatePct)} />
            </dl>
          </WidgetCard>

          <WidgetCard title="Calls: Scheduled / Taken / Outcomes">
            <dl className="grid grid-cols-3 gap-y-2 text-sm">
              <Metric label="Scheduled" value={String(overallSetter.callsScheduled)} />
              <Metric label="Taken" value={String(overallSetter.callsTaken)} />
              <Metric label="Show-Up Rate" value={fmtPct(overallSetter.showUpRatePct)} />
              <Metric label="No-Shows" value={String(overallSetter.noShows)} />
              <Metric label="Cancels" value={String(overallSetter.cancels)} />
              <Metric label="Declines" value={String(overallSetter.declines)} />
            </dl>
          </WidgetCard>
        </div>
      </section>

      {/* Closers */}
      <section className="space-y-3">
        <SectionLabel>Closers</SectionLabel>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <WidgetCard title="Close Rate by Closer" chip="Selected range">
            {closerCloseRates.length === 0 ? (
              <EmptyState label="No closers on the roster yet." />
            ) : (
              <ResponsiveContainer width="100%" height={Math.max(120, closerCloseRates.length * 36)}>
                <BarChart data={closerCloseRates} layout="vertical" margin={{ left: 16 }}>
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => `${Number(v).toFixed(1)}%`} />
                  <Bar dataKey="closeRate" fill="#34c759" radius={4} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </WidgetCard>

          <WidgetCard title="Loss Reason Breakdown" chip="Selected range">
            {lossReasonData.length === 0 ? (
              <EmptyState label="No lost deals in this range." />
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={lossReasonData} dataKey="value" nameKey="name" outerRadius={70} label>
                    {lossReasonData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </WidgetCard>

          <WidgetCard title="Offer & Close Rates">
            <dl className="grid grid-cols-2 gap-y-2 text-sm">
              <Metric label="Offer Rate" value={fmtPct(overallCloser.offerRatePct)} />
              <Metric label="Close Rate (of Calls Taken)" value={fmtPct(overallCloser.closeRatePct)} />
              <Metric label="Close Rate (of Offers)" value={fmtPct(overallCloser.closeRateOnOffersPct)} />
              <Metric label="Revenue / Call Taken" value={overallCloser.revenuePerCallTaken === null ? "—" : fmtMoney(overallCloser.revenuePerCallTaken)} />
            </dl>
          </WidgetCard>

          <WidgetCard title="Sale Type & Deal Size">
            <dl className="grid grid-cols-2 gap-y-2 text-sm">
              <Metric label="1-Call Sales" value={String(overallCloser.oneCallSales)} />
              <Metric label="Follow-Up Sales" value={String(overallCloser.followUpSales)} />
              <Metric label="Avg Deal Size" value={overallCloser.avgDealSize === null ? "—" : fmtMoney(overallCloser.avgDealSize)} />
              <Metric label="Follow-Ups Aging 7d+" value={String(overallCloser.followUpAgingCount)} alert={overallCloser.followUpAgingCount > 0} />
            </dl>
          </WidgetCard>
        </div>
      </section>

      {/* Money */}
      <section className="space-y-3">
        <SectionLabel>Money</SectionLabel>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <WidgetCard title="Revenue & Cash">
            <dl className="grid grid-cols-2 gap-y-2 text-sm">
              <Metric label="Deposits" value={fmtMoney(money.deposits)} />
              <Metric label="Total Sales" value={String(money.totalSales)} />
              <Metric label="Revenue Generated" value={fmtMoney(money.revenueGenerated)} />
              <Metric label="Cash Collected" value={fmtMoney(money.cashCollected)} />
              <Metric label="Refunds/Clawbacks" value={fmtMoney(money.refunds)} />
              <Metric label="Net Revenue" value={fmtMoney(money.netRevenue)} />
            </dl>
          </WidgetCard>

          <WidgetCard title="Collection Health">
            <dl className="grid grid-cols-2 gap-y-2 text-sm">
              <Metric label="Deposit → Paid-in-Full" value={fmtPct(money.depositToPaidPct)} />
              <Metric
                label="Avg Days to Collect"
                value={money.avgDaysToCollect === null ? "—" : fmtNum(money.avgDaysToCollect)}
                alert={(money.avgDaysToCollect ?? 0) > 14}
              />
              <Metric label="Goal Completion" value={fmtPct(money.goalCompletionPct)} />
              <Metric label="Revenue Goal" value={fmtMoney(money.revenueGoal)} />
            </dl>
          </WidgetCard>

          <WidgetCard title="Commissions Earned per Rep" chip="Net of clawbacks">
            {commissions.length === 0 ? (
              <EmptyState label="No won deals with a closer assigned yet." />
            ) : (
              <ul className="space-y-1 text-sm">
                {commissions.map((c) => (
                  <li key={c.name} className="flex justify-between">
                    <span className="text-neutral-600">{c.name}</span>
                    <span className="font-medium text-neutral-900">{fmtMoney(c.earnings)}</span>
                  </li>
                ))}
              </ul>
            )}
          </WidgetCard>
        </div>
      </section>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-400">
      {children}
    </h2>
  );
}

function Metric({ label, value, alert }: { label: string; value: string; alert?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-neutral-500">{label}</dt>
      <dd className={alert ? "font-medium text-red-600" : "font-medium text-neutral-900"}>{value}</dd>
    </div>
  );
}
