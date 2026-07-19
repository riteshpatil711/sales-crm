import { getLeads } from "@/lib/data/leads";
import { computeProjection } from "@/lib/projection";
import { getLeadFlags } from "@/lib/metrics";
import { ProjectionView } from "@/components/projection/projection-view";

export default async function ProjectionPage() {
  const leads = await getLeads();
  const projection = computeProjection(leads);

  const leakyLeads = leads
    .map((lead) => ({ lead, flags: getLeadFlags(lead, lead.last_touch_at) }))
    .filter(({ flags }) => flags.followUpAging || flags.bookingLagLeak || flags.depositUnpaidLeak);

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-neutral-900">Projection</h1>
      <ProjectionView projection={projection} leakyLeads={leakyLeads} />
    </div>
  );
}
