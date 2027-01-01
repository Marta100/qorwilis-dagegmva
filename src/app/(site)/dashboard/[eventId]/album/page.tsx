import { Card, CardContent } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { Download, ExternalLink, Images } from "lucide-react";
import Link from "next/link";
import QRCode from "qrcode";
import { planFeatures } from "@/lib/config";
import { imageId } from "@/lib/upload";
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
    <div className="grid gap-6 lg:grid-cols-[24rem_minmax(0,1fr)]">
      <Card className="print-area h-fit text-center"><CardContent className="space-y-4">
        <h2 className="text-xl font-semibold">{t.album.qrTitle}</h2>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={url} className="mx-auto w-72 max-w-full rounded-xl border p-2" />
        <p className="font-heading text-lg">{event.title}</p>
        <p className="text-sm text-muted-foreground">{t.album.guestTitle}</p>
        <p className="break-all font-mono text-sm text-muted-foreground">{url}</p>
        <div className="flex flex-wrap justify-center gap-2 print:hidden">
          <a href={qr} download={`qr-${eventId}.png`} className={buttonVariants({ variant: "outline" })}><Download aria-hidden /> {t.album.downloadQr}</a>
          <PrintButton label={t.common.print} />
        </div>
      </CardContent></Card>
      <Card className="print:hidden"><CardContent className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold">{t.album.title}</h2>
            <p className="text-sm text-muted-foreground">{t.album.subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/invite/${eventId}/album`} target="_blank" className={buttonVariants({ variant: "outline" })}>{fmt(t.album.photos, { n: photos.length })} <ExternalLink aria-hidden /></Link>
            {(photos.length > 0 || (event.coverUrl && imageId(event.coverUrl))) && (
              <a href={`/api/export/photos?event=${eventId}`} className={buttonVariants()}><Download aria-hidden /> {t.album.downloadAll}</a>
            )}
          </div>
        </div>
        <HostAlbum eventId={eventId} photos={photos} />
      </CardContent></Card>
    </div>
  );
}
