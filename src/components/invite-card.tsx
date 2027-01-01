import { CalendarPlus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { CoverImage } from "@/components/cover-image";
import { Ornament } from "@/components/ornament";
import { WeddingNames } from "@/components/wedding-names";
import type { Locale } from "@/lib/config";
import type { EventDoc } from "@/lib/data/types";
import { formatEventDate, googleCalendarUrl, mapLink, realCover } from "@/lib/event-utils";
import { fmt, type Dict } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** The part of an event the card shows. date may be "" in the editor, while the host has none typed. */
export type InviteCardEvent = Pick<EventDoc, "type" | "title" | "hosts" | "date" | "locationName" | "address" | "mapUrl" | "message" | "template" | "coverUrl" | "coverCrop">;

/**
 * Top of the invitation: cover, names, date, venue and the message. The guest page and the editor's live preview
 * both draw it, so they cannot differ. Sizes follow the "invite" container (616px = a 640px screen), not the screen,
 * so the editor can show the phone layout on a computer.
 */
export function InviteCard({ e, t, locale, guest, closed }: { e: InviteCardEvent; t: Dict; locale: Locale; guest?: string; closed?: boolean }) {
  const when = e.date ? formatEventDate(e.date, locale) : null;
  const map = mapLink(e);
  const cover = realCover(e.coverUrl);
  const wedding = e.type === "wedding";
  return (
    <>
      <Card className="block border-0 overflow-hidden rounded-[2rem] bg-card/85 shadow-xl backdrop-blur py-0">
        {cover && (
          // Framed by the host in the editor (default: upper-third focus keeps faces inside the 16:10 crop).
          <CoverImage src={cover} crop={e.coverCrop} className="aspect-[16/10] w-full" imgClassName="dark:brightness-[.8]" />
        )}
        <div className="p-3">
          <div className="tpl-frame @container rounded-[1.5rem] px-5 py-10 @min-[616px]/invite:px-10 @min-[616px]/invite:py-14 text-center">
            {guest && <p className={cn("mb-2 text-lg", wedding && "wedding-greeting text-xl")}>{fmt(t.invite.dear, { name: guest })}</p>}
            <p className={cn("tpl-kicker text-sm tpl-accent", wedding && "wedding-greeting text-base")}>{t.eventTypes[e.type]} · {t.invite.invited}</p>
            {/* At a wedding the couple's names lead and the title only repeats them; other events lead with the title. */}
            {/* Names and titles scale with the card width (cqi) so a long word like „საახალწლო" fits whole: wraps only between words. */}
            <h1 className={cn("tpl-heading mt-4 text-balance leading-tight", wedding ? "wedding-names text-[clamp(1.5rem,17cqi,3.75rem)] leading-none" : "text-[clamp(1.125rem,9.5cqi,3rem)] break-normal hyphens-none")}>{wedding && e.hosts ? <WeddingNames text={e.hosts} /> : e.title}</h1>
            {!wedding && e.hosts && <p className="mt-2 text-lg opacity-80">{e.hosts}</p>}
            <Ornament template={e.template} className="my-6" />
            <div className="grid gap-6 text-lg @min-[616px]/invite:grid-cols-2">
              <div>
                <p className="text-sm font-medium tpl-accent">{t.invite.when}</p>
                {when && <p className="mt-1 font-medium capitalize">{when.date}</p>}
                {when && <p className="text-3xl font-semibold tpl-accent">{when.time}</p>}
              </div>
              <div>
                <p className="text-sm font-medium tpl-accent">{t.invite.where}</p>
                <p className="mt-1 font-medium">{e.locationName}</p>
                {e.address && <p className="opacity-75">{e.address}</p>}
              </div>
            </div>
            {!closed && (
              <a href="#rsvp" className={buttonVariants({ size: "lg", className: "mt-8 w-full max-w-sm px-4 text-[clamp(0.8rem,8cqi,1.125rem)] shadow-md" })}>
                {t.invite.rsvpCta}
              </a>
            )}
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {map && (
                <a href={map} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", className: "bg-card" })}>
                  {t.invite.openMap}
                </a>
              )}
              {when && (
                <a href={googleCalendarUrl(e)} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", className: "bg-card" })}>
                  <CalendarPlus aria-hidden className="size-5" /> {t.invite.addToCalendar}
                </a>
              )}
            </div>
          </div>
        </div>
      </Card>

      {e.message && (
        <Card className="block border-0 rounded-[2rem] bg-card/85 p-6 @min-[616px]/invite:p-9 text-center shadow-lg backdrop-blur">
          <p className={cn("whitespace-pre-line font-heading text-xl leading-relaxed", wedding && "wedding-greeting text-2xl")}>“{e.message}”</p>
        </Card>
      )}
    </>
  );
}
