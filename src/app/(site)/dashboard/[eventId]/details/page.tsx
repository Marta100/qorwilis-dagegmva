import { Alert, AlertTitle } from "@/components/ui/alert";
import Link from "next/link";
import QRCode from "qrcode";
import { planFeatures } from "@/lib/config";
import { loadHostEvent } from "@/lib/host";
import { getI18n } from "@/lib/i18n/server";
import { DEFAULT_COVER_CROP, realCover, toInputs } from "@/lib/event-utils";
import { getOrigin } from "@/lib/origin";
import { DeleteEventButton, EventDetailsForm } from "@/components/event-forms";
import { ShareBox } from "@/components/dashboard-nav";

export default async function DetailsPage({ params, searchParams }: PageProps<"/dashboard/[eventId]/details">) {
  const { eventId } = await params;
  const { new: isNew } = await searchParams;
  const { event: e } = await loadHostEvent(eventId);
  const [{ t }, origin] = await Promise.all([getI18n(), getOrigin()]);
  const { date, time } = toInputs(e.date);
  const inviteUrl = `${origin}/invite/${e._id}`;
  const qr = await QRCode.toDataURL(inviteUrl, { width: 480, margin: 1, color: { dark: "#3b2f22", light: "#ffffff" } });
  return (
    <div className="space-y-7">
      {isNew === "1" && (
        <Alert variant="success" role="status">
          <AlertTitle className="font-heading text-2xl font-semibold">{t.event.createdBanner}</AlertTitle>
          <ol className="mt-2 list-decimal space-y-2 pl-6">
            <li>{t.event.next1}</li>
            <li>
              {t.event.next2}{" "}
              <Link href={`/invite/${e._id}`} target="_blank" className="font-medium text-sage-ink underline underline-offset-2">{t.event.previewInvite}</Link>
            </li>
            <li>{t.event.next3}</li>
          </ol>
        </Alert>
      )}
      <h2 className="text-2xl font-semibold">{t.event.detailsTitle}</h2>
      <EventDetailsForm
        key={e._id}
        eventId={e._id}
        pro={planFeatures(e.plan).pro}
        inviteUrl={inviteUrl}
        share={<ShareBox url={inviteUrl} title={e.title} qr={qr} />}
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
          colors: e.colors ?? {},
          envelope: e.envelope !== false,
          coverUrl: realCover(e.coverUrl) ?? "",
          coverCrop: e.coverCrop ?? DEFAULT_COVER_CROP,
          videoUrl: e.videoUrl ?? "",
          rsvpDeadline: toInputs(e.rsvpDeadline).date,
          timeline: e.timeline,
          giftEnabled: e.gift.enabled,
          adultsOnly: !!e.adultsOnly,
          giftTitle: e.gift.title ?? "",
          giftBank: e.gift.bank,
          giftIban: e.gift.iban,
          giftHolder: e.gift.holder,
          giftFee: e.gift.fee ? String(e.gift.fee) : "",
        }}
      />
      <div className="flex justify-end border-t pt-5">
        <DeleteEventButton eventId={e._id} title={e.title} />
      </div>
    </div>
  );
}
