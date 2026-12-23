"use client";
import { Card, CardContent } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/client";

/**
 * The real guest page (/invite/:id) in a frame: same theme, fonts, notes and gift fund, without editor chrome.
 * reloadKey changes after each save so the frame shows the saved version. `share` (the invite-link card) sits under the frame.
 */
export function GuestPreview({ url, reloadKey, share }: { url: string; reloadKey: unknown; share?: React.ReactNode }) {
  const { t } = useI18n();
  const e = t.event;
  return (
    <Card id="guest-preview" className="scroll-mt-24"><CardContent className="space-y-6">
      <div>
        <h3 className="text-2xl font-semibold">{e.guestView}</h3>
        <p className="text-sm text-muted-foreground">{e.guestViewHint}</p>
      </div>
      {/* Phone-width frame: most guests open the link on a phone. */}
      <div className="mx-auto w-full max-w-[420px] overflow-hidden rounded-[2rem] border-8 border-foreground/85 shadow-xl">
        <iframe key={String(reloadKey)} src={`${url}?preview=1`} title={e.guestView} className="h-[760px] w-full bg-background" />
      </div>
      {share}
    </CardContent></Card>
  );
}
