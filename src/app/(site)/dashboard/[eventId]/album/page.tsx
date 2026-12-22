import { Images } from "lucide-react";
import Link from "next/link";
import QRCode from "qrcode";
import { planFeatures } from "@/lib/config";
import { listPhotos } from "@/lib/dataService";
import { loadHostEvent } from "@/lib/host";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { getOrigin } from "@/lib/origin";
import { HostAlbum } from "@/components/album";
import { ProLock } from "@/components/pro-lock";
import { PrintButton } from "@/components/print-button";

export default async function AlbumPage({ params }: PageProps<"/dashboard/[eventId]/album">) {
  const { eventId } = await params;
  const { event } = await loadHostEvent(eventId);
  const [{ t }, origin] = await Promise.all([getI18n(), getOrigin()]);
  if (!planFeatures(event.plan).pro) return <ProLock eventId={eventId} title={t.album.title} text={t.album.lockedText} icon={<Images aria-hidden className="size-9" strokeWidth={1.5} />} />;

  const url = `${origin}/invite/${eventId}/album`;
  const [qr, photos] = await Promise.all([
    QRCode.toDataURL(url, { width: 480, margin: 1, color: { dark: "#3b2f22", light: "#ffffff" } }),
    listPhotos(eventId),
  ]);

  return (
    <div className="grid gap-5 lg:grid-cols-[18rem_1fr]">
      <section className="print-area h-fit space-y-3 rounded-2xl border bg-card p-5 text-center shadow-sm">
        <h2 className="font-semibold">{t.album.qrTitle}</h2>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={url} className="mx-auto w-56 rounded-xl border p-2" />
        <p className="font-heading text-lg">{event.title}</p>
        <p className="text-sm text-muted-foreground">{t.album.guestTitle}</p>
        <p className="break-all font-mono text-xs text-muted-foreground">{url}</p>
        <div className="flex flex-wrap justify-center gap-2 print:hidden">
          <a href={qr} download={`qr-${eventId}.png`} className="inline-flex h-10 items-center rounded-full border px-4 text-sm hover:bg-muted">⬇ {t.album.downloadQr}</a>
          <PrintButton label={t.common.print} />
        </div>
      </section>
      <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm print:hidden">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">{t.album.title}</h2>
            <p className="text-sm text-muted-foreground">{t.album.subtitle}</p>
          </div>
          <Link href={`/invite/${eventId}/album`} target="_blank" className="text-sm text-primary hover:underline">{fmt(t.album.photos, { n: photos.length })} ↗</Link>
        </div>
        <HostAlbum eventId={eventId} photos={photos} />
      </section>
    </div>
  );
}
