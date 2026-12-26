import { Card } from "@/components/ui/card";
import { Banknote, Copy, Images, PiggyBank } from "lucide-react";
import type { Metadata } from "next";
import { InviteCard } from "@/components/invite-card";
import { InviteEnvelope, ReplayEnvelope } from "@/components/invite-envelope";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BRAND, LOCALES, ageGroupsFor, planFeatures } from "@/lib/config";
import { getEvent, isId } from "@/lib/dataService";
import { fmt, formatDate } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { setLanguage } from "@/app/actions/auth";
import { fundTitle, videoSrc, youtubeId } from "@/lib/event-utils";
import { isOwnVideoUrl } from "@/lib/upload";
import { RsvpForm } from "@/components/rsvp-form";
import { CopyButton } from "@/components/copy-button";
import { Button, buttonVariants } from "@/components/ui/button";
import { themeStyle } from "@/lib/theme";
import { validateMemberName } from "@/lib/validation";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/invite/[eventId]">): Promise<Metadata> {
  const { eventId } = await params;
  const e = isId(eventId) ? await getEvent(eventId) : null;
  return e ? { title: e.title, description: e.message?.slice(0, 160), robots: { index: false } } : {};
}

export default async function InvitePage({ params, searchParams }: PageProps<"/invite/[eventId]">) {
  const { eventId } = await params;
  // ?preview=1: shown inside the host's editor; the guest-side language and theme switches would change the editor too.
  const query = await searchParams;
  const preview = query.preview === "1";
  // ?to=Name greets one guest. Anyone can edit the link, so only a real-looking name is shown.
  const to = typeof query.to === "string" ? query.to.trim() : "";
  const guest = validateMemberName(to) ? undefined : to;
  if (!isId(eventId)) notFound();
  const [{ t, locale }, e] = await Promise.all([getI18n(), getEvent(eventId)]);
  if (!e) notFound();

  const pro = planFeatures(e.plan).pro;
  const video = pro ? youtubeId(e.videoUrl) : null;
  const clip = pro && !video && e.videoUrl && isOwnVideoUrl(e.videoUrl) ? videoSrc(e.videoUrl) : null;
  // eslint-disable-next-line react-hooks/purity -- server component, rendered per request
  const closed = !!e.rsvpDeadline && new Date(e.rsvpDeadline).getTime() < Date.now();
  const sealed = !preview && e.envelope !== false;
  const wedding = e.type === "wedding";
  const adultsOnly = wedding && !!e.adultsOnly;

  const page = (
    // The size container must not wrap the envelope: older browsers pin fixed elements to it instead of the screen.
    <div className="@container/invite px-3 py-6 sm:py-10">
      <main className="mx-auto max-w-2xl space-y-6">
        {!preview && <div className="flex flex-wrap items-center justify-between gap-1">
        {sealed && <ReplayEnvelope />}
        <form action={setLanguage} className="ml-auto flex gap-1 text-sm">
          {LOCALES.map((l) => (
            <Button key={l} name="lang" value={l} variant="ghost" size="icon" aria-pressed={l === locale} className={cn("uppercase", l === locale ? "bg-foreground/80 text-background hover:bg-foreground hover:text-background" : "opacity-80 hover:opacity-100")}>
              {l}
            </Button>
          ))}
        </form>
        </div>}

        <InviteCard e={e} t={t} locale={locale} guest={guest} closed={closed} />

        {adultsOnly && (
          <Card className="block rounded-[2rem] border border-gold/50 bg-card/85 p-6 sm:p-9 text-center shadow-lg backdrop-blur">
            <p className="wedding-greeting text-xl leading-relaxed">{t.invite.adultsOnly}</p>
          </Card>
        )}

        {video && (
          <Card className="block border-0 overflow-hidden rounded-[2rem] bg-card/85 shadow-lg py-0">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${video}`}
              title={e.title}
              className="aspect-video w-full"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </Card>
        )}

        {clip && (
          <Card className="block border-0 overflow-hidden rounded-[2rem] bg-card/85 shadow-lg py-0">
            <video src={clip} title={e.title} controls playsInline preload="metadata" className="aspect-video w-full bg-black/85" />
          </Card>
        )}

        {e.timeline.length > 0 && (
          <Card className="block border-0 rounded-[2rem] bg-card/85 p-6 sm:p-9 shadow-lg backdrop-blur">
            <h2 className="mb-5 text-center font-heading text-3xl font-semibold">{t.invite.timeline}</h2>
            <ol className="relative space-y-5 border-l-2 border-dashed border-[color:var(--tpl-accent)]/40 pl-6">
              {e.timeline.map((item, i) => (
                <li key={i} className="relative">
                  <span aria-hidden className="absolute -left-[1.95rem] top-1.5 size-4 rounded-full border-4 border-[color:var(--tpl-accent)] bg-card" />
                  <p className="text-xl font-semibold tpl-accent">{item.time}</p>
                  <p className="text-lg font-medium">{item.title}</p>
                  {item.place && <p className="text-sm opacity-70">{item.place}</p>}
                </li>
              ))}
            </ol>
          </Card>
        )}

        {/* RSVP */}
        <Card id="rsvp" className="block border-0 scroll-mt-4 rounded-[2rem] bg-card/90 p-6 sm:p-9 shadow-lg backdrop-blur">
          <h2 className="text-center font-heading text-3xl font-semibold">{t.rsvp.title}</h2>
          {e.rsvpDeadline && !closed && (
            <p className="mb-5 mt-1 text-center text-sm opacity-70">{fmt(t.invite.deadline, { date: formatDate(e.rsvpDeadline, locale) })}</p>
          )}
          <div className="mt-4">
            <RsvpForm eventId={e._id} closed={closed} ageGroups={ageGroupsFor(e.type, e.adultsOnly)} under6Note={wedding && !adultsOnly} solo={e.type === "corporate"} />
          </div>
        </Card>

        {/* Corporate: employee fee (when employees pay), with the account if given */}
        {e.type === "corporate" && e.gift.enabled && !!e.gift.fee && (
          <Card className="block rounded-[2rem] border-2 border-gold/50 bg-gradient-to-br from-champagne to-card p-6 sm:p-9 text-center shadow-lg">
            <Banknote aria-hidden className="mx-auto size-14 tpl-accent" strokeWidth={1.5} />
            <h2 className="mt-3 font-heading text-3xl font-semibold">{t.invite.corpFeeTitle}</h2>
            <p className="mt-2 text-3xl font-semibold">{fmt(t.invite.corpFeeAmount, { fee: e.gift.fee })}</p>
            {e.gift.iban && (
              <>
                <p className="mx-auto mt-2 max-w-md opacity-80">{t.invite.corpFeeText}</p>
                <div className="mx-auto mt-5 max-w-md rounded-2xl bg-card p-6 text-left shadow-sm">
                  <p className="text-sm text-muted-foreground">{t.banks[e.gift.bank]}</p>
                  <p className="mt-1 flex flex-wrap gap-x-2 font-mono text-xl font-semibold">
                    {e.gift.iban.match(/.{1,4}/g)?.map((g, i) => <span key={i} className="whitespace-nowrap">{g}</span>)}
                  </p>
                  {e.gift.holder && (
                    <p className="mt-1 text-sm">
                      <span className="text-muted-foreground">{t.invite.holder}:</span> {e.gift.holder}
                    </p>
                  )}
                </div>
                <CopyButton text={e.gift.iban} label={t.invite.copyIban} icon={<Copy aria-hidden className="size-5" />} toastText={t.invite.ibanCopied} className="mt-4" />
              </>
            )}
          </Card>
        )}

        {/* Gift fund */}
        {e.type !== "corporate" && e.gift.enabled && e.gift.iban && (
          <Card className="block rounded-[2rem] border-2 border-gold/50 bg-gradient-to-br from-champagne to-card p-6 sm:p-9 text-center shadow-lg">
            <PiggyBank aria-hidden className="mx-auto size-14 tpl-accent" strokeWidth={1.5} />
            <h2 className="mt-3 font-heading text-3xl font-semibold">{fundTitle(e, t)}</h2>
            <p className="mx-auto mt-2 max-w-md opacity-80">{t.invite.fundText}</p>
            <div className="mx-auto mt-5 max-w-md rounded-2xl bg-card p-6 text-left shadow-sm">
              <p className="text-sm text-muted-foreground">{t.banks[e.gift.bank]}</p>
              <p className="mt-1 flex flex-wrap gap-x-2 font-mono text-xl font-semibold">
                {e.gift.iban.match(/.{1,4}/g)?.map((g, i) => <span key={i} className="whitespace-nowrap">{g}</span>)}
              </p>
              {e.gift.holder && (
                <p className="mt-1 text-sm">
                  <span className="text-muted-foreground">{t.invite.holder}:</span> {e.gift.holder}
                </p>
              )}
            </div>
            <CopyButton text={e.gift.iban} label={t.invite.copyIban} icon={<Copy aria-hidden className="size-5" />} toastText={t.invite.ibanCopied} className="mt-4" />
          </Card>
        )}

        {pro && (
          <Card className="block border-0 rounded-[2rem] bg-card/85 p-6 sm:p-9 text-center shadow-lg">
            <h2 className="flex items-center justify-center gap-3 font-heading text-2xl font-semibold"><Images aria-hidden className="size-7 tpl-accent" /> {t.invite.album}</h2>
            <p className="mt-2 opacity-75">{t.invite.albumText}</p>
            <Link href={`/invite/${e._id}/album`} className={buttonVariants({ variant: "outline", className: "mt-4 bg-card" })}>
              {t.invite.albumOpen}
            </Link>
          </Card>
        )}

        <p className="pb-4 text-center text-sm opacity-80">
          <Link href="/" className="hover:underline">{fmt(t.invite.poweredBy, { brand: BRAND.name })}</Link>
        </p>
      </main>
    </div>
  );
  return (
    <div className={cn("min-h-screen", `tpl-${e.template}`)} style={themeStyle(e.template, e.colors)}>
      {sealed ? <InviteEnvelope type={e.type} template={e.template} colors={e.colors} guest={guest}>{page}</InviteEnvelope> : page}
    </div>
  );
}
