// Pure, DB-free dashboard calculations. Every number here is derived from
// `leads` + `daily_activity` rows already fetched elsewhere — nothing is
// re-entered or stored redundantly.
//
// A few metric names in the original spec don't map 1:1 onto a single
// stored field, so the mapping used here is documented inline. Revisit if
// the team's actual usage of these terms turns out to mean something else.

import { getLeadFlags, isLeaking } from "@/lib/metrics";
import type { LeadWithNames } from "@/lib/data/leads";
import type { DailyActivityRow, LossReason } from "@/lib/types/database";

export interface DashboardFilters {
  repId?: string; // matches setter_id OR closer_id
  source?: string;
  dateFrom?: string;
  dateTo?: string;
}

function inRange(dateStr: string | null, from?: string, to?: string) {
  if (!dateStr) return false;
  const t = new Date(dateStr).getTime();
  if (from && t < new Date(from).getTime()) return false;
  if (to && t > new Date(to).getTime()) return false;
  return true;
}

export function applyFilters(leads: LeadWithNames[], filters: DashboardFilters) {
  return leads.filter((l) => {
    if (filters.repId && l.setter_id !== filters.repId && l.closer_id !== filters.repId) {
      return false;
    }
    if (filters.source && l.source !== filters.source) return false;
    if ((filters.dateFrom || filters.dateTo) && !inRange(l.date_created, filters.dateFrom, filters.dateTo)) {
      return false;
    }
    return true;
  });
}

function avg(nums: number[]): number | null {
  if (nums.length === 0) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function pct(numerator: number, denominator: number): number | null {
  if (denominator === 0) return null;
  return (numerator / denominator) * 100;
}

export function computeSetterMetrics(
  leads: LeadWithNames[],
  dailyActivity: DailyActivityRow[],
  setterId?: string,
) {
  const scoped = setterId ? leads.filter((l) => l.setter_id === setterId) : leads;
  const activity = setterId
    ? dailyActivity.filter((a) => a.setter_id === setterId)
    : dailyActivity;

  const dialsDms = activity.reduce((sum, a) => sum + a.dials_dms_sent, 0);
  const conversations = activity.reduce((sum, a) => sum + a.conversations, 0);
  const booked = scoped.filter((l) => l.date_meeting_booked).length;

  const speedToLeadMinutes = avg(
    scoped
      .filter((l) => l.first_contact_at)
      .map(
        (l) =>
          (new Date(l.first_contact_at!).getTime() - new Date(l.date_created).getTime()) /
          60_000,
      ),
  );

  const bookingLagDays = avg(
    scoped
      .filter((l) => l.date_meeting_booked && l.date_of_meeting)
      .map(
        (l) =>
          (new Date(l.date_of_meeting!).getTime() - new Date(l.date_meeting_booked!).getTime()) /
          86_400_000,
      ),
  );

  const callsScheduled = scoped.filter((l) => l.date_of_meeting).length;
  const callsTaken = scoped.filter((l) => l.meeting_status === "show").length;
  const noShows = scoped.filter((l) => l.meeting_status === "no_show").length;
  const cancels = scoped.filter((l) => l.meeting_status === "cancel").length;
  const declines = scoped.filter((l) => l.meeting_status === "rescheduled_by_them").length;
  const dqCount = scoped.filter((l) => l.meeting_status === "dq").length;

  return {
    dialsDms,
    conversations,
    conversationsToBookedPct: pct(booked, conversations),
    speedToLeadMinutes,
    bookingLagDays,
    callsScheduled,
    callsTaken,
    declines,
    cancels,
    noShows,
    showUpRatePct: pct(callsTaken, callsScheduled),
    dqRatePct: pct(dqCount, booked),
  };
}

export function computeCloserMetrics(leads: LeadWithNames[], closerId?: string) {
  const scoped = closerId ? leads.filter((l) => l.closer_id === closerId) : leads;

  const callsTaken = scoped.filter((l) => l.meeting_status === "show").length;
  const offersMade = scoped.filter((l) => l.offer_made === true).length;
  const won = scoped.filter((l) => l.status === "won");
  const oneCallSales = won.filter((l) => l.sale_type === "one_call").length;
  const followUpSales = won.filter((l) => l.sale_type === "follow_up").length;

  const dealSizes = won.map((l) => l.total_deal_value ?? 0);
  const revenue = dealSizes.reduce((a, b) => a + b, 0);

  const lossReasons = scoped.filter((l) => l.status === "lost");
  const lossReasonCounts = lossReasons.reduce<Record<string, number>>((acc, l) => {
    if (l.loss_reason) acc[l.loss_reason] = (acc[l.loss_reason] ?? 0) + 1;
    return acc;
  }, {});

  const followUpAgingCount = scoped.filter((l) =>
    isLeaking({ followUpAging: getLeadFlags(l, l.last_touch_at).followUpAging, bookingLagLeak: false, depositUnpaidLeak: false }),
  ).length;

  return {
    offerRatePct: pct(offersMade, callsTaken),
    closeRatePct: pct(won.length, callsTaken),
    closeRateOnOffersPct: pct(won.length, offersMade),
    oneCallSales,
    followUpSales,
    avgDealSize: avg(dealSizes),
    revenuePerCallTaken: callsTaken > 0 ? revenue / callsTaken : null,
    lossReasonCounts: lossReasonCounts as Partial<Record<LossReason, number>>,
    followUpAgingCount,
  };
}

export function computeMoneyMetrics(leads: LeadWithNames[], revenueGoal: number) {
  const won = leads.filter((l) => l.status === "won");

  const deposits = leads.reduce((sum, l) => sum + (l.deposit_amount ?? 0), 0);
  const totalSales = won.length;
  const revenueGenerated = won.reduce((sum, l) => sum + (l.total_deal_value ?? 0), 0);
  const cashCollected = leads.reduce((sum, l) => sum + (l.cash_collected ?? 0), 0);
  const refunds = leads.reduce((sum, l) => sum + (l.refund_amount ?? 0), 0);
  const netRevenue = revenueGenerated - refunds;

  const depositedLeads = leads.filter((l) => l.deposit_amount && l.deposit_amount > 0);
  const paidInFullOfDeposited = depositedLeads.filter((l) => l.date_paid_in_full);

  // Approximation: we don't store a separate "date deposit received" field,
  // so Days to Collect uses date_meeting_booked as the deal's effective
  // start. Revisit if a dedicated deposit-date field gets added later.
  const daysToCollect = avg(
    paidInFullOfDeposited
      .filter((l) => l.date_meeting_booked)
      .map(
        (l) =>
          (new Date(l.date_paid_in_full!).getTime() - new Date(l.date_meeting_booked!).getTime()) /
          86_400_000,
      ),
  );

  return {
    deposits,
    totalSales,
    revenueGenerated,
    cashCollected,
    depositToPaidPct: pct(paidInFullOfDeposited.length, depositedLeads.length),
    avgDaysToCollect: daysToCollect,
    refunds,
    netRevenue,
    revenueGoal,
    goalCompletionPct: pct(netRevenue, revenueGoal),
  };
}

export function computeCommissionsByRep(leads: LeadWithNames[]) {
  const won = leads.filter((l) => l.status === "won");
  const byCloser = new Map<string, { name: string; earnings: number }>();

  for (const l of won) {
    if (!l.closer_id || !l.closer_name) continue;
    const revenue = l.total_deal_value ?? 0;
    const refunds = l.refund_amount ?? 0;
    const pctRate = (l.commission_pct ?? 0) / 100;
    const earnings = Math.max(0, revenue - refunds) * pctRate;

    const existing = byCloser.get(l.closer_id) ?? { name: l.closer_name, earnings: 0 };
    existing.earnings += earnings;
    byCloser.set(l.closer_id, existing);
  }

  return Array.from(byCloser.values()).sort((a, b) => b.earnings - a.earnings);
}
