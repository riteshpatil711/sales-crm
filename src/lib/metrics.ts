// Pure, DB-free calculations shared across the board, lead log, dashboard,
// and projection module. Keeping these here (rather than inline in
// components) means "nothing is entered twice" extends to derived numbers
// too — every screen computes from the same functions.

import type { LeadRow } from "@/lib/types/database";

const DAY_MS = 1000 * 60 * 60 * 24;

export function daysSince(date: string | null): number | null {
  if (!date) return null;
  return (Date.now() - new Date(date).getTime()) / DAY_MS;
}

/** (revenue - refunds) * commission % */
export function computeEarnings(lead: Pick<LeadRow, "total_deal_value" | "refund_amount" | "commission_pct">): number {
  const revenue = lead.total_deal_value ?? 0;
  const refunds = lead.refund_amount ?? 0;
  const pct = (lead.commission_pct ?? 0) / 100;
  return Math.max(0, revenue - refunds) * pct;
}

export interface LeadFlags {
  followUpAging: boolean; // Follow-Up Ongoing, no touch in 7+ days
  bookingLagLeak: boolean; // booked -> meeting > 4 days
  depositUnpaidLeak: boolean; // deposit taken, unpaid 14+ days
}

export function getLeadFlags(
  lead: LeadRow,
  lastTouchDate: string | null,
): LeadFlags {
  const followUpAging =
    lead.status === "follow_up_ongoing" &&
    (() => {
      const d = daysSince(lastTouchDate ?? lead.date_created);
      return d !== null && d >= 7;
    })();

  const bookingLagLeak =
    !!lead.date_meeting_booked &&
    !!lead.date_of_meeting &&
    (new Date(lead.date_of_meeting).getTime() -
      new Date(lead.date_meeting_booked).getTime()) /
      DAY_MS >
      4;

  const depositUnpaidLeak =
    !!lead.deposit_amount &&
    lead.deposit_amount > 0 &&
    !lead.date_paid_in_full &&
    (() => {
      const d = daysSince(lead.date_meeting_booked ?? lead.date_created);
      return d !== null && d >= 14;
    })();

  return { followUpAging, bookingLagLeak, depositUnpaidLeak };
}

export function isLeaking(flags: LeadFlags): boolean {
  return flags.followUpAging || flags.bookingLagLeak || flags.depositUnpaidLeak;
}

export const STATUS_LABELS: Record<LeadRow["status"], string> = {
  new: "New",
  proposal: "Proposal",
  deposit: "Deposit",
  follow_up_ongoing: "Follow-Up Ongoing",
  meeting_follow_up: "Meeting Follow-Up",
  won: "Won",
  lost: "Lost",
};

export const MEETING_STATUS_LABELS: Record<string, string> = {
  show: "Show",
  no_show: "No-Show",
  rescheduled_by_us: "Rescheduled By Us",
  rescheduled_by_them: "Rescheduled By Them",
  cancel: "Cancel",
  dq: "DQ",
};

export const LOSS_REASON_LABELS: Record<string, string> = {
  price: "Price",
  timing: "Timing",
  partner_spouse: "Partner/Spouse",
  competitor: "Competitor",
  ghosted: "Ghosted",
  not_qualified: "Not Qualified",
};
