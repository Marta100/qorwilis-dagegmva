"use client";
import { Copy, ExternalLink } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { CopyButton } from "@/components/copy-button";
import { buttonVariants } from "@/components/ui/button";

/**
 * The real guest page (/invite/:id) in a frame: same theme, fonts, notes and gift fund, without editor chrome.
 * reloadKey changes after each save so the frame shows the saved version.
 */
export function GuestPreview({ url, reloadKey }: { url: string; reloadKey: unknown }) {
  const { t } = useI18n();
  const e = t.event;
  return (
    <section id="guest-preview" className="scroll-mt-4 space-y-3 rounded-2xl border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold">{e.guestView}</h3>
          <p className="text-sm text-muted-foreground">{e.guestViewHint}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={url} label={e.copyInvite} toastText={e.inviteCopied} icon={<Copy aria-hidden className="size-4" />} variant="outline" className="h-11" />
          <a href={url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", className: "h-11 rounded-full" })}>
            <ExternalLink aria-hidden className="size-4" /> {e.openInvite}
          </a>
        </div>
      </div>
      {/* Phone-width frame: most guests open the link on a phone. */}
      <div className="mx-auto w-full max-w-[420px] overflow-hidden rounded-[2rem] border-8 border-foreground/85 shadow-xl">
        <iframe key={String(reloadKey)} src={`${url}?preview=1`} title={e.guestView} className="h-[760px] w-full bg-background" />
      </div>
    </section>
  );
}
