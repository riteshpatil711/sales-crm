import { getRoster } from "@/lib/data/roster";
import { TeamTable } from "@/components/settings/team-table";

export default async function TeamPage() {
  const roster = await getRoster();
  return <TeamTable roster={roster} />;
}
