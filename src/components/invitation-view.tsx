import type { Locale } from "@/lib/config";
import { fmt, formatDate, type Dict } from "@/lib/i18n";
import { rsvpOpen, type WeddingDTO } from "@/lib/wedding";
import { CopyButton, GiftNoteForm, RsvpForm } from "./invitation-parts";

type Guest = {
  token: string;
  guestName: string;
  maxPeople: number;
  status: "pending" | "yes" | "no";
  attending: number;
  message?: string;
  giftAt?: string;
};

export function InvitationView({
  w,
  guest,
  t,
  locale,
  preview,
  showVideo,
}: {
  w: WeddingDTO;
  guest: Guest;
  t: Dict;
  locale: Locale;
  preview?: boolean;
  showVideo: boolean;
}) {
  const showKulaba = w.kulabaEnabled && !!w.iban;
  return (
    <div className={`tpl-${w.template} min-h-screen px-4 py-10`}>
      {preview && (
        <p className="mx-auto mb-4 max-w-xl rounded-lg bg-foreground/80 px-4 py-2 text-center text-sm text-background">
          {t.invite.previewBanner}
        </p>
      )}
      <article className="tpl-frame mx-auto max-w-xl space-y-10 rounded-2xl bg-white/60 px-6 py-10 text-center shadow-sm backdrop-blur-sm sm:px-10">
        {w.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={w.coverUrl} alt="" className="mx-auto aspect-[4/5] w-full max-w-sm rounded-xl object-cover" />
        )}
        <header className="space-y-3">
          <p className="text-lg">{fmt(t.invite.dear, { name: guest.guestName })}</p>
          <h1 className="tpl-accent font-heading text-4xl font-semibold leading-tight sm:text-5xl">
            {w.partner1} <span className="font-normal">&amp;</span> {w.partner2}
          </h1>
          <p className="text-sm uppercase tracking-[0.25em] opacity-80">{t.invite.invitesYou}</p>
          {w.date && <p className="font-heading text-2xl">{formatDate(w.date, locale)}</p>}
          {w.welcomeText && <p className="mx-auto max-w-md whitespace-pre-line leading-relaxed">{w.welcomeText}</p>}
        </header>

        {w.schedule.length > 0 && (
          <section className="space-y-4">
            <h2 className="tpl-accent font-heading text-2xl">{t.invite.schedule}</h2>
            <ol className="space-y-4">
              {w.schedule.map((s, i) => (
                <li key={i}>
                  <p className="font-heading text-xl">{s.time}</p>
                  <p className="font-medium">{s.title}</p>
                  {s.place && <p className="text-sm opacity-80">{s.place}</p>}
                  {s.mapUrl && (
                    <a href={s.mapUrl} target="_blank" rel="noopener noreferrer" className="tpl-accent text-sm underline">
                      📍 {t.invite.map}
                    </a>
                  )}
                </li>
              ))}
            </ol>
          </section>
        )}

        {showVideo && w.videoUrl && (
          <section className="space-y-3">
            <h2 className="tpl-accent font-heading text-2xl">{t.invite.video}</h2>
            <video src={w.videoUrl} controls playsInline className="w-full rounded-xl" />
          </section>
        )}

        <section className="space-y-4 text-left">
          <h2 className="tpl-accent text-center font-heading text-2xl">{t.invite.rsvpTitle}</h2>
          <RsvpForm
            token={guest.token}
            maxPeople={guest.maxPeople}
            current={{ status: guest.status, attending: guest.attending, message: guest.message ?? "" }}
            open={preview || rsvpOpen(w)}
            deadlineLabel={w.rsvpDeadline ? formatDate(w.rsvpDeadline, locale) : undefined}
            preview={preview}
          />
        </section>

        {showKulaba && (
          <section className="space-y-4">
            <h2 className="tpl-accent font-heading text-2xl">🏺 {t.invite.kulabaTitle}</h2>
            <p className="text-sm">{t.invite.kulabaText}</p>
            <div className="space-y-2 rounded-xl border bg-white/70 p-4 text-sm">
              <p className="text-xs uppercase opacity-60">{t.invite.iban}</p>
              <p className="break-all font-mono text-base font-semibold tracking-wide">{w.iban}</p>
              <CopyButton text={w.iban!} />
              {w.bankName && <p><span className="opacity-60">{t.invite.bank}:</span> {w.bankName}</p>}
              {w.accountHolder && <p><span className="opacity-60">{t.invite.holder}:</span> {w.accountHolder}</p>}
            </div>
            <GiftNoteForm token={guest.token} done={!!guest.giftAt} preview={preview} />
          </section>
        )}
      </article>
    </div>
  );
}
