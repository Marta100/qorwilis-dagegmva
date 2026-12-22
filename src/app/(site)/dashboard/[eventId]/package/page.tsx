import { loadGuests, loadHostEvent } from "@/lib/host";
import { PackageCalculator } from "@/components/package-calculator";

export default async function PackagePage({ params }: PageProps<"/dashboard/[eventId]/package">) {
  const { eventId } = await params;
  const { event } = await loadHostEvent(eventId);
  const { stats } = await loadGuests(eventId);
  return <PackageCalculator key={JSON.stringify(event.package)} eventId={eventId} stats={stats} initial={event.package} birthday={event.type === "birthday"} corporate={event.type === "corporate"} />;
}
