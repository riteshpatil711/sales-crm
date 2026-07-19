import { fmtMoney, fmtPct } from "@/components/dashboard/widgets";
import type { ProjectionResult } from "@/lib/projection";
import type { LeadWithNames } from "@/lib/data/leads";
import type { LeadFlags } from "@/lib/metrics";

export function ProjectionView({
  projection,
  leakyLeads,
}: {
  projection: ProjectionResult;
  leakyLeads: { lead: LeadWithNames; flags: LeadFlags }[];
}) {
  const monthName = new Date().toLocaleString(undefined, { month: "long" });

  return (
    <div className="space-y-6">
      <p className="text-sm text-neutral-500">
        Forecast for the rest of <strong>{monthName}</strong>, based on{" "}
        {projection.remainingMeetingsScheduled} meeting
        {projection.remainingMeetingsScheduled === 1 ? "" : "s"} still scheduled and trailing
        30-day show-up / offer / close rates.
      </p>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <CaseCard title="Worst Case" tone="worst" data={projection.worst} />
        <CaseCard title="Expected Case" tone="expected" data={projection.expected} />
        <CaseCard title="Best Case" tone="best" data={projection.best} />
      </div>

      <div className="rounded-lg border border-neutral-200 bg-white p-4 text-sm">
        <p className="text-neutral-500">
          Already secured this month: <span className="font-medium text-neutral-900">{fmtMoney(projection.securedRevenueThisMonth)}</span> revenue,{" "}
          <span className="font-medium text-neutral-900">{fmtMoney(projection.securedCashThisMonth)}</span> cash collected.
        </p>
      </div>

      <div>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-400">
          Leak Indicators
        </h2>
        {leakyLeads.length === 0 ? (
          <p className="text-sm text-neutral-400">No leaks flagged right now.</p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-red-200">
            <table className="w-full text-sm">
              <thead className="bg-red-50 text-red-700">
                <tr>
                  <th className="px-3 py-2 text-left">Lead</th>
                  <th className="px-3 py-2 text-left">Issue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-red-100 bg-white">
                {leakyLeads.map(({ lead, flags }) => (
                  <tr key={lead.id}>
                    <td className="px-3 py-2 font-medium text-neutral-900">{lead.lead_name}</td>
                    <td className="px-3 py-2 text-red-600">
                      {[
                        flags.followUpAging && "Follow-up aging 7+ days",
                        flags.bookingLagLeak && "Booking lag over 4 days",
                        flags.depositUnpaidLeak && "Deposit unpaid 14+ days",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function CaseCard({
  title,
  tone,
  data,
}: {
  title: string;
  tone: "best" | "expected" | "worst";
  data: ProjectionResult["best"];
}) {
  const border =
    tone === "best" ? "border-green-300" : tone === "worst" ? "border-red-300" : "border-neutral-200";
  return (
    <div className={`rounded-lg border-2 bg-white p-4 ${border}`}>
      <h3 className="text-sm font-semibold text-neutral-900">{title}</h3>
      <p className="mt-2 text-2xl font-semibold text-neutral-900">{fmtMoney(data.projectedRevenue)}</p>
      <p className="text-xs text-neutral-500">projected revenue</p>
      <p className="mt-2 text-lg font-medium text-neutral-700">{fmtMoney(data.projectedCash)}</p>
      <p className="text-xs text-neutral-500">projected cash collected</p>

      <dl className="mt-3 space-y-1 border-t border-neutral-100 pt-3 text-xs text-neutral-500">
        <div className="flex justify-between"><dt>Show-up rate</dt><dd>{fmtPct(data.rates.showUpRate * 100)}</dd></div>
        <div className="flex justify-between"><dt>Offer rate</dt><dd>{fmtPct(data.rates.offerRate * 100)}</dd></div>
        <div className="flex justify-between"><dt>Close rate (offers)</dt><dd>{fmtPct(data.rates.closeRateOnOffers * 100)}</dd></div>
        <div className="flex justify-between"><dt>Avg deal size</dt><dd>{fmtMoney(data.rates.avgDealSize)}</dd></div>
      </dl>
    </div>
  );
}
