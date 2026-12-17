import { Link2 } from "lucide-react";
import { loadHostEvent } from "@/lib/host";
import { getI18n } from "@/lib/i18n/server";
import { getOrigin } from "@/lib/origin";
import { ManagerSummary } from "@/components/manager-summary";
import { PrintButton } from "@/components/print-button";
import { CopyButton } from "@/components/copy-button";

export default async function SummaryPage({ params }: PageProps<"/dashboard/[eventId]/summary">) {
  const { eventId } = await params;
  const { event } = await loadHostEvent(eventId);
  const [{ t, locale }, origin] = await Promise.all([getI18n(), getOrigin()]);
  const shareUrl = `${origin}/summary/${event.summaryToken}`;
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm md:flex-row md:items-center print:hidden">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{t.summary.title}</p>
          <p className="text-sm text-muted-foreground">{t.summary.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={shareUrl} label={t.summary.shareLink} icon={<Link2 aria-hidden className="size-4" />} toastText={t.common.copied} variant="outline" className="h-11" />
          <PrintButton label={t.common.print} />
        </div>
      </div>
      <ManagerSummary event={event} t={t} locale={locale} heading="h2" />
    </div>
  );
}
