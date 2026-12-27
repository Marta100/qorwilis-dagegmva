"use client";
import { RotateCcw } from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties } from "react";
import { preload } from "react-dom";
import { Button } from "@/components/ui/button";
import type { EventType, TemplateId } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { envelopeStyle, type InviteColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** Outline of the top flap in a 100 x 100 box. */
const POINTED = "M0 0H100V18Q100 25 95 31L55 95Q50 101 45 95L5 31Q0 25 0 18Z";
const TOP_FLAP: Record<EventType, string> = {
  wedding: POINTED, birthday: POINTED, engagement: POINTED, corporate: POINTED,
  christening: "M0 0H100V30C100 76 78 99 50 99S0 76 0 30Z",
  other: "M0 0H100V42C100 74 86 66 74 82 64 95 58 98 50 98S36 95 26 82C14 66 0 74 0 42Z",
};

/** Length of the .env-* animations in globals.css. */
const OPENING_MS = 1100;

const Replay = createContext(() => {});

/**
 * Covers the invitation with a sealed envelope until the guest opens or skips it. The invitation is already on the page
 * underneath, so nothing loads after opening; the four flaps swing off the screen and reveal it. `framed` fits it into the editor's preview box instead of the whole screen.
 */
export function InviteEnvelope({ type, template, colors, guest, framed, children }: {
  type: EventType;
  template: TemplateId;
  colors?: InviteColors;
  guest?: string;
  framed?: boolean;
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  const [phase, setPhase] = useState<"sealed" | "opening" | "open">("sealed");
  const envelope = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);
  preload(`/envelopes/${type}.webp`, { as: "image" });

  // Keyboard and screen reader users follow the change: first the envelope, then the invitation.
  const started = useRef(false);
  useEffect(() => {
    if (phase === "sealed" && (started.current || !framed)) envelope.current?.focus({ preventScroll: true });
    if (phase === "open") content.current?.focus({ preventScroll: true });
    started.current = true;
  }, [phase, framed]);

  useEffect(() => {
    if (phase !== "opening") return;
    const done = setTimeout(() => setPhase("open"), OPENING_MS);
    return () => clearTimeout(done);
  }, [phase]);

  const toTop = () => (framed ? content.current : window)?.scrollTo({ top: 0, behavior: "instant" });
  const open = () => {
    toTop();
    setPhase(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "open" : "opening");
  };
  const replay = () => {
    toTop();
    setPhase("sealed");
  };

  return (
    <Replay value={replay}>
      <div className={cn(framed && "relative h-full overflow-hidden")}>
        <div ref={content} tabIndex={-1} inert={phase !== "open"} className={cn("outline-none", framed && "h-full overflow-y-auto", phase === "opening" && "env-content")}>
          {children}
        </div>
        {phase !== "open" && (
          <section aria-label={t.invite.envelope} data-phase={phase}
            className={cn("env-stage inset-0 z-50 overflow-hidden print:hidden", framed ? "absolute" : "fixed", "text-(--env-ink)")}
            style={envelopeStyle(type, template, colors) as CSSProperties}>
            <noscript><style>{".env-stage{display:none}"}</style></noscript>
            <Button type="button" variant="ghost" size="sm" onClick={() => setPhase("open")} className="env-skip absolute top-3 right-3 z-10 bg-(--env-paper) text-(--env-ink) hover:bg-(--env-ink) hover:text-(--env-paper)">
              {t.invite.envelopeSkip}
            </Button>
            <span aria-hidden className="env-page" />
            <Button ref={envelope} type="button" variant="ghost" onClick={open} disabled={phase === "opening"}
              className="group/envelope absolute inset-0 h-full w-full rounded-none border-0 p-0 whitespace-normal text-(--env-ink) hover:bg-transparent hover:text-(--env-ink) focus-visible:ring-0 disabled:opacity-100">
              <span className="env">
                <Flap side="left" d="M0 0 100 50 0 100Z" fill="var(--env-side)" />
                <Flap side="right" d="M100 0 0 50 100 100Z" fill="var(--env-side)" />
                <Flap side="bottom" d="M0 100V88Q0 80 5 74L45 9Q50 1 55 9L95 74Q100 80 100 88V100Z" fill="var(--env-paper)" />
                <Flap side="top" d={TOP_FLAP[type]} fill="var(--env-flap)" trim />
                <span aria-hidden className="env-art">
                  {type === "engagement" && <span className="env-branch" style={{ backgroundImage: "url(/envelopes/engagement-branch.webp)" }} />}
                  <span className="env-seal" data-type={type} style={{ backgroundImage: `url(/envelopes/${type}.webp)` }}>
                    {type === "wedding" && ["left", "right"].map((side) => (
                      <span key={side} data-side={side} className="env-ribbon" style={{ backgroundImage: `url(/envelopes/wedding-${side}.webp)` }} />
                    ))}
                  </span>
                </span>
                <span className="env-label">
                  {guest && <span aria-hidden className="env-name">{fmt(t.invite.dear, { name: guest }).replace(/,$/, "")}</span>}
                  <span className="rounded-full bg-(--env-ink) px-6 py-2.5 text-base text-(--env-paper) group-focus-visible/envelope:ring-3 group-focus-visible/envelope:ring-(--env-ink) group-focus-visible/envelope:ring-offset-3 group-focus-visible/envelope:ring-offset-(--env-paper)">
                    {t.invite.envelopeOpen}
                  </span>
                </span>
              </span>
            </Button>
          </section>
        )}
      </div>
    </Replay>
  );
}

function Flap({ side, d, fill, trim }: { side: "top" | "right" | "bottom" | "left"; d: string; fill: string; trim?: boolean }) {
  return (
    <svg aria-hidden data-side={side} viewBox="0 0 100 100" preserveAspectRatio="none" className="env-flap">
      <path d={d} fill={fill} stroke={trim ? "var(--env-trim)" : "var(--env-edge)"} strokeWidth={trim ? 2.5 : 1} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Seals the envelope again. Works anywhere inside InviteEnvelope. */
export function ReplayEnvelope() {
  const { t } = useI18n();
  const replay = useContext(Replay);
  return (
    <Button type="button" variant="ghost" size="sm" onClick={replay}>
      <RotateCcw aria-hidden /> {t.invite.envelopeReplay}
    </Button>
  );
}
