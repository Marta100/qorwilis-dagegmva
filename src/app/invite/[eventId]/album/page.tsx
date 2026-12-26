import { Card } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import Link from "next/link";
import { notFound } from "next/navigation";
import { planFeatures } from "@/lib/config";
import { getEvent, isId, listPhotos } from "@/lib/dataService";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { GuestAlbumUpload } from "@/components/album";
import { themeStyle } from "@/lib/theme";
import { cn } from "@/lib/utils";

export const metadata = { robots: { index: false } };

export default async function GuestAlbumPage({ params }: PageProps<"/invite/[eventId]/album">) {
  const { eventId } = await params;
  if (!isId(eventId)) notFound();
  const [{ t }, e] = await Promise.all([getI18n(), getEvent(eventId)]);
  if (!e) notFound();
  const pro = planFeatures(e.plan).pro;
  const photos = pro ? await listPhotos(eventId) : [];

  return (
    <div className={cn("min-h-screen px-3 py-8", `tpl-${e.template}`)} style={themeStyle(e.template, e.colors)}>
      <div className="mx-auto max-w-3xl space-y-6">
        <Link href={`/invite/${e._id}`} className={buttonVariants({ variant: "ghost" })}><ArrowLeft aria-hidden /> {e.title}</Link>
        <Card className="block border-0 rounded-[2rem] bg-card/90 p-6 sm:p-9 text-center shadow-lg">
          <h1 className="font-heading text-4xl font-semibold">{t.album.guestTitle}</h1>
          {pro ? (
            <>
              <p className="mx-auto mt-2 max-w-lg opacity-80">{t.album.guestText}</p>
              <GuestAlbumUpload eventId={e._id} />
            </>
          ) : (
            <p className="mt-3 opacity-80">{t.album.notPro}</p>
          )}
        </Card>
        {photos.length > 0 && (
          <Card className="block border-0 rounded-[2rem] bg-card/85 p-5 shadow-lg">
            <p className="mb-3 px-2 text-sm opacity-70">{fmt(t.album.photos, { n: photos.length })}</p>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {photos.map((p) => (
                <a key={p._id} href={p.url} target="_blank" rel="noopener noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={p.uploaderName ?? ""} loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
                </a>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
