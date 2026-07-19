// End-of-month revenue/cash forecast. This is inherently a heuristic, not
// an exact calculation — the approach and its assumptions are documented
// inline so they can be tuned once real usage data exists.
//
// Method:
// 1. Look at the trailing 30 days of meetings to get show-up / offer /
//    close-on-offer rates and average deal size.
// 2. Apply the "expected" (30-day blended) rates to meetings still
//    scheduled for the rest of the current month to project new revenue.
// 3. "Best" and "worst" case use the single best/worst 7-day bucket's
//    rates within that trailing window, instead of the blended average.
// 4. Cash is more conservative than revenue: only the historical
//    deposit-to-paid-in-full rate of newly projected revenue is counted
//    as cash for the month; the rest is treated as still-pipeline.

import type { LeadWithNames } from "@/lib/data/leads";

const DAY_MS = 86_400_000;
const WEEK_MS = DAY_MS * 7;

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
function endOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
}

interface Rates {
  showUpRate: number;
  offerRate: number;
  closeRateOnOffers: number;
  avgDealSize: number;
}

function ratesFor(leads: LeadWithNames[]): Rates {
  const scheduled = leads.filter((l) => l.date_of_meeting);
  const shown = scheduled.filter((l) => l.meeting_status === "show");
  const offers = shown.filter((l) => l.offer_made === true);
  const won = shown.filter((l) => l.status === "won");
  const dealSizes = won.map((l) => l.total_deal_value ?? 0);

  return {
    showUpRate: scheduled.length ? shown.length / scheduled.length : 0,
    offerRate: shown.length ? offers.length / shown.length : 0,
    closeRateOnOffers: offers.length ? won.length / offers.length : 0,
    avgDealSize: dealSizes.length ? dealSizes.reduce((a, b) => a + b, 0) / dealSizes.length : 0,
  };
}

function projectNewRevenue(remainingMeetings: number, rates: Rates) {
  const projectedSales = remainingMeetings * rates.showUpRate * rates.offerRate * rates.closeRateOnOffers;
  return projectedSales * rates.avgDealSize;
}

export interface ProjectionCase {
  projectedRevenue: number;
  projectedCash: number;
  rates: Rates;
}

export interface ProjectionResult {
  remainingMeetingsScheduled: number;
  securedRevenueThisMonth: number;
  securedCashThisMonth: number;
  best: ProjectionCase;
  expected: ProjectionCase;
  worst: ProjectionCase;
}

export function computeProjection(allLeads: LeadWithNames[], now: Date = new Date()): ProjectionResult {
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  const trailingStart = new Date(now.getTime() - 30 * DAY_MS);
  const trailingLeads = allLeads.filter(
    (l) => l.date_of_meeting && new Date(l.date_of_meeting) >= trailingStart && new Date(l.date_of_meeting) <= now,
  );

  const expectedRates = ratesFor(trailingLeads);

  // Split the trailing window into ~4 weekly buckets to find best/worst.
  const buckets: LeadWithNames[][] = [[], [], [], []];
  for (const lead of trailingLeads) {
    const age = now.getTime() - new Date(lead.date_of_meeting!).getTime();
    const bucketIndex = Math.min(3, Math.floor(age / WEEK_MS));
    buckets[bucketIndex].push(lead);
  }
  const bucketRates = buckets.filter((b) => b.length > 0).map(ratesFor);
  const closeRatesOnly = bucketRates.map((r) => r.showUpRate * r.offerRate * r.closeRateOnOffers);

  const bestIndex = closeRatesOnly.length
    ? closeRatesOnly.indexOf(Math.max(...closeRatesOnly))
    : -1;
  const worstIndex = closeRatesOnly.length
    ? closeRatesOnly.indexOf(Math.min(...closeRatesOnly))
    : -1;

  const bestRates = bestIndex >= 0 ? bucketRates[bestIndex] : expectedRates;
  const worstRates = worstIndex >= 0 ? bucketRates[worstIndex] : expectedRates;

  const remainingMeetings = allLeads.filter(
    (l) =>
      l.date_of_meeting &&
      new Date(l.date_of_meeting) >= now &&
      new Date(l.date_of_meeting) <= monthEnd &&
      l.status !== "won" &&
      l.status !== "lost",
  ).length;

  const monthToDateLeads = allLeads.filter(
    (l) => l.date_of_meeting && new Date(l.date_of_meeting) >= monthStart && new Date(l.date_of_meeting) <= now,
  );
  const securedRevenueThisMonth = monthToDateLeads
    .filter((l) => l.status === "won")
    .reduce((sum, l) => sum + (l.total_deal_value ?? 0), 0);
  const securedCashThisMonth = monthToDateLeads.reduce((sum, l) => sum + (l.cash_collected ?? 0), 0);

  const depositedLeads = allLeads.filter((l) => l.deposit_amount && l.deposit_amount > 0);
  const paidInFullRate = depositedLeads.length
    ? depositedLeads.filter((l) => l.date_paid_in_full).length / depositedLeads.length
    : 0;

  function buildCase(rates: Rates): ProjectionCase {
    const projectedRevenue = securedRevenueThisMonth + projectNewRevenue(remainingMeetings, rates);
    const newRevenue = projectedRevenue - securedRevenueThisMonth;
    const projectedCash = securedCashThisMonth + newRevenue * paidInFullRate;
    return { projectedRevenue, projectedCash, rates };
  }

  return {
    remainingMeetingsScheduled: remainingMeetings,
    securedRevenueThisMonth,
    securedCashThisMonth,
    best: buildCase(bestRates),
    expected: buildCase(expectedRates),
    worst: buildCase(worstRates),
  };
}
