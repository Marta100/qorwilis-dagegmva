import { notFound } from "next/navigation";
import { getEventBySummaryToken } from "@/lib/dataService";
import { getI18n } from "@/lib/i18n/server";
import { ManagerSummary } from "@/components/manager-summary";
import { PrintButton } from "@/components/print-button";

export const metadata = { robots: { index: false } };

// Read-only summary for the venue manager; the secret token in the link is the only access check.
export default async function PublicSummaryPage({ params }: PageProps<"/summary/[token]">) {
  const { token } = await params;
  if (!/^[\w-]{10,40}$/.test(token)) notFound();
  const [{ t, locale }, event] = await Promise.all([getI18n(), getEventBySummaryToken(token)]);
  if (!event) notFound();
  return (
    <div className="min-h-screen bg-muted/40 px-3 py-8">
      <div className="mx-auto mb-4 flex max-w-3xl justify-end print:hidden">
        <PrintButton label={t.common.print} />
      </div>
      <ManagerSummary event={event} t={t} locale={locale} />
    </div>
  );
}
