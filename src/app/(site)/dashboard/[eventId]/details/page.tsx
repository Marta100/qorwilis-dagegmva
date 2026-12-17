import { PLANS } from "@/lib/config";
import { loadHostEvent } from "@/lib/host";
import { getI18n } from "@/lib/i18n/server";
import { toInputs } from "@/lib/event-utils";
import { DeleteEventButton, EventDetailsForm } from "@/components/event-forms";

export default async function DetailsPage({ params, searchParams }: PageProps<"/dashboard/[eventId]/details">) {
  const { eventId } = await params;
  const { new: isNew } = await searchParams;
  const { event: e } = await loadHostEvent(eventId);
  const { t } = await getI18n();
  const { date, time } = toInputs(e.date);
  return (
    <div className="space-y-5">
      {isNew === "1" && <p className="rounded-2xl border border-sage/50 bg-sage-soft p-4 text-sm font-medium">🎉 {t.event.createdBanner}</p>}
      <h2 className="text-xl font-semibold">{t.event.detailsTitle}</h2>
      <EventDetailsForm
        key={e._id}
        eventId={e._id}
        pro={PLANS[e.plan].pro}
        initial={{
          type: e.type,
          title: e.title,
          hosts: e.hosts,
          date,
          time,
          locationName: e.locationName,
          address: e.address ?? "",
          mapUrl: e.mapUrl ?? "",
          message: e.message ?? "",
          template: e.template,
          coverUrl: e.coverUrl ?? "",
          videoUrl: e.videoUrl ?? "",
          rsvpDeadline: toInputs(e.rsvpDeadline).date,
          timeline: e.timeline,
          giftEnabled: e.gift.enabled,
          giftTitle: e.gift.title ?? "",
          giftBank: e.gift.bank,
          giftIban: e.gift.iban,
          giftHolder: e.gift.holder,
        }}
      />
      <div className="flex justify-end border-t pt-5">
        <DeleteEventButton eventId={e._id} title={e.title} />
      </div>
    </div>
  );
}
