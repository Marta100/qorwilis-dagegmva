import { requireRole } from "@/lib/auth";
import { PLANS } from "@/lib/config";
import { getMyWedding, toDateInput } from "@/lib/wedding";
import { WeddingForm } from "@/components/wedding-form";

export default async function WeddingSettingsPage() {
  const s = await requireRole("couple");
  const w = await getMyWedding(s.userId);
  return (
    <WeddingForm
      videoAllowed={PLANS[w.plan].video}
      initial={{
        partner1: w.partner1 ?? "",
        partner2: w.partner2 ?? "",
        date: toDateInput(w.date),
        template: w.template,
        coverUrl: w.coverUrl ?? "",
        welcomeText: w.welcomeText ?? "",
        schedule: (w.schedule ?? []).map((i) => ({
          time: i.time ?? "",
          title: i.title ?? "",
          place: i.place ?? "",
          mapUrl: i.mapUrl ?? "",
        })),
        rsvpDeadline: toDateInput(w.rsvpDeadline),
        kulabaEnabled: w.kulabaEnabled,
        iban: w.iban ?? "",
        bankName: w.bankName ?? "",
        accountHolder: w.accountHolder ?? "",
        videoUrl: w.videoUrl ?? "",
      }}
    />
  );
}
