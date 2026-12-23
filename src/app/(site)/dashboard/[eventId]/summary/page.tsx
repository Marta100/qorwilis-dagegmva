import { Card } from "@/components/ui/card";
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
    <div className="space-y-6">
      <Card className="mx-auto max-w-4xl gap-5 px-(--card-spacing) print:hidden">
        <div className="min-w-0 flex-1">
          <p className="text-2xl font-semibold">{t.summary.title}</p>
          <p className="text-muted-foreground">{t.summary.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <CopyButton text={shareUrl} label={t.summary.shareLink} icon={<Link2 aria-hidden className="size-5" />} toastText={t.common.copied} variant="outline" />
          <PrintButton label={t.common.print} />
        </div>
      </Card>
      <ManagerSummary event={event} t={t} locale={locale} heading="h2" />
    </div>
  );
}
