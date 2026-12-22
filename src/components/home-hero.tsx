import Link from "next/link";
import { ArrowRight, Cross, Gem, PenLine } from "lucide-react";
import { Envelope } from "@/components/envelope";
import type { Dict } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const GOLD = "#c4a468";
const LINE = "#d6c4a0";

/** Botanical gold sprig for the hero frame's corners (drawn for top-left). */
function CornerSprig({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 90 90" className={cn("absolute size-16 lg:size-[5.25rem]", className)} fill="none" stroke={GOLD} strokeWidth="1" strokeLinecap="round">
      <path d="M6 84C12 54 32 26 78 8" />
      <path d="M20 60c-8-6-10-14-8-20M34 40c-2-9 1-16 6-20" />
      {[[18, 62, -60], [26, 50, 20], [36, 38, -70], [46, 30, 10], [58, 22, -80], [68, 14, 0]].map(([x, y, r]) => (
        <path key={x} d="M0 0c4-8 12-11 18-9-4 8-11 11-18 9Z" transform={`translate(${x} ${y}) rotate(${r})`} />
      ))}
      <circle cx="82" cy="6" r="2.2" />
      <circle cx="10" cy="72" r="1.4" />
    </svg>
  );
}

/** A loose invitation card in the hero collage. Position and size come from `className`. */
function Paper({ className, children }: { className: string; children: React.ReactNode }) {
  return <div className={cn("absolute aspect-[130/187] w-[20%] rounded-[5px] p-[1.1cqi] shadow-[0_10px_20px_rgb(70_50_30/0.14)]", className)}>{children}</div>;
}

/** Inner hairline frame of a collage card. */
function Frame({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("relative flex h-full flex-col items-center justify-center gap-[0.7cqi] border px-[1.2cqi] text-center", className)}>{children}</div>;
}

/** Placeholder text lines under a card title. */
function Lines({ color, n = 3 }: { color: string; n?: number }) {
  return (
    <span className="mt-[1.2cqi] flex w-[52%] flex-col gap-[1cqi]">
      {Array.from({ length: n }, (_, i) => <span key={i} className="h-px w-full" style={{ background: color }} />)}
    </span>
  );
}

/** A plain blush envelope (back view, flap down) used as filler in the collage. */
function BlankEnvelope({ className }: { className: string }) {
  return (
    <svg aria-hidden viewBox="0 0 150 106" className={cn("absolute drop-shadow-[0_8px_12px_rgb(70_50_30/0.12)]", className)}>
      <rect width="150" height="106" rx="2" fill="#e6d8cb" />
      <path d="M0 0 75 58 150 0Z" fill="#dccbbb" />
      <path d="M0 106 62 52M150 106 88 52" stroke="#d3c1af" strokeWidth="0.8" />
    </svg>
  );
}

/** Small olive sprig for christening cards. */
function Olive({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 60 60" className={className} fill="#a3ad85" stroke="#7f8b60" strokeWidth="0.7">
      <path d="M6 54C20 40 34 24 54 6" fill="none" />
      {[[16, 42, -50], [24, 34, 30], [32, 26, -50], [40, 18, 30], [48, 11, -40]].map(([x, y, r]) => (
        <path key={x} d="M0 0c4-7 11-10 16-8-4 7-10 10-16 8Z" transform={`translate(${x} ${y}) rotate(${r})`} />
      ))}
    </svg>
  );
}

/** Thin floral line drawing (roses and leaves) for ivory cards. */
function Floral({ className, color = GOLD }: { className?: string; color?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 80 60" className={className} fill="none" stroke={color} strokeWidth="0.9" strokeLinecap="round">
      <path d="M6 56C24 44 40 30 74 6" />
      <circle cx="56" cy="16" r="7" />
      <path d="M56 9c3 3 3 11 0 14M49 16c3-3 11-3 14 0M52 12c4 1 6 5 5 8" />
      <circle cx="30" cy="38" r="5" />
      <path d="M30 33c2 2 2 8 0 10M25 38c2-2 8-2 10 0" />
      {[[16, 48, -40], [42, 26, 40], [66, 8, -30], [24, 44, 60]].map(([x, y, r]) => (
        <path key={`${x}${y}`} d="M0 0c4-6 10-8 14-6-4 6-10 8-14 6Z" transform={`translate(${x} ${y}) rotate(${r})`} />
      ))}
    </svg>
  );
}

/** Two clinking champagne flutes. */
function Flutes({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 40 40" className={className} fill="none" stroke="#b8955a" strokeWidth="1" strokeLinecap="round">
      <path d="M8 6h8l-1 12c0 3-2 5-4 5s-3-2-3-5Z" transform="rotate(-14 12 20)" />
      <path d="M11 23v11M7 35h8" transform="rotate(-14 12 20)" />
      <path d="M24 6h8l-1 12c0 3-2 5-4 5s-3-2-3-5Z" transform="rotate(14 28 20)" />
      <path d="M27 23v11M23 35h8" transform="rotate(14 28 20)" />
      <path d="M20 4v-3M16 5l-2-2M24 5l2-2" />
    </svg>
  );
}

/** Home hero: double gold frame, copy and CTAs on the left, a collage of invitations on the right. */
export function HomeHero({ t, href }: { t: Dict; href: string }) {
  const h = t.home;
  const c = h.collage;
  const [w1, ...rest] = c.confirmed.split(" ");
  return (
    <section className="relative overflow-hidden border-b border-[#e3d8c6] bg-[#f5f0e6]">
      {/* Soft paper panel behind the collage. */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden w-[46%] bg-[#ede6da] [clip-path:polygon(22%_0,100%_0,100%_100%,0_100%)] lg:block" />
      {/* Double hairline frame with botanical corners. */}
      <div aria-hidden className="pointer-events-none absolute inset-3 border lg:inset-[18px]" style={{ borderColor: LINE }} />
      <div aria-hidden className="pointer-events-none absolute inset-[18px] border lg:inset-[26px]" style={{ borderColor: LINE }} />
      <CornerSprig className="left-1 top-1 lg:left-4 lg:top-3" />
      <CornerSprig className="bottom-1 left-1 -scale-y-100 lg:bottom-3 lg:left-4" />
      <CornerSprig className="right-1 top-1 -scale-x-100 lg:right-4 lg:top-3" />

      <div className="relative mx-auto grid max-w-[65rem] items-center gap-8 px-8 pt-14 lg:h-[26rem] lg:grid-cols-[minmax(0,31rem)_1fr] lg:px-0 lg:pt-0">
        <div className="relative z-10 lg:pr-6">
          <h1 className="font-sans text-[2.1rem] font-light leading-[1.25] text-[#2a2622] lg:text-[2.3rem]">{h.heroTitle}</h1>
          <p className="mt-5 max-w-[26rem] text-base leading-[1.45] text-[#3a342e]">{h.heroText}</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href={href} className="inline-flex h-11 items-center justify-center rounded-md bg-[#c4a468] px-5 text-[15px] text-[#2b2115] shadow-[0_6px_14px_rgb(150_115_55/0.28)] transition hover:bg-[#b8955a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:h-10">
              {h.ctaInvite}
            </Link>
            <Link href="/vendors" className="inline-flex h-11 items-center justify-center rounded-md border border-[#cdbb9c] bg-[#faf7f1] px-5 text-[15px] text-[#2a2622] transition hover:border-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:h-10">
              {h.ctaVendors}
            </Link>
          </div>
        </div>

        {/* Collage: decorative, hidden from screen readers; bleeds off the right and bottom edges like the mockup. */}
        <div aria-hidden className="relative h-[19rem] select-none sm:h-[24rem] lg:h-full">
          <div className="@container absolute left-0 top-0 aspect-[648/418] w-[150%] sm:w-[118%] lg:w-[40.5rem]">
            <BlankEnvelope className="left-[43%] top-[-8%] w-[23%]" />
            <BlankEnvelope className="left-[11.5%] top-[77.5%] w-[20%]" />

            <div className="absolute left-0 top-[11.5%] w-[31.2%]">
              <Envelope>
                <div className="relative flex h-full flex-col items-center pt-[11%] text-center text-[#3b3530]">
                  <Floral className="absolute left-[3%] top-[3%] w-[30%] -scale-x-100" />
                  <Floral className="absolute right-[3%] top-[3%] w-[30%]" />
                  <span className="text-[1.9cqi] leading-tight">{c.couple}</span>
                  <span className="mt-[0.4cqi] text-[1.3cqi] text-[#5c534a]">{c.when}</span>
                  <span className="relative mt-[1cqi] grid w-[88%] grid-cols-3 text-[1.15cqi] leading-tight">
                    <span aria-hidden className="absolute inset-x-[16%] top-[1.1cqi] border-t border-dashed border-[#c9ab74]/70" />
                    {[[PenLine, "13:00", c.t1], [Cross, "15:00", c.t2], [Gem, "19:00", c.t3]].map(([Icon, time, label]) => {
                      const I = Icon as typeof PenLine;
                      return (
                        <span key={time as string} className="relative flex flex-col items-center">
                          <I className="size-[2.2cqi] bg-[#fbf7ef] text-[#a6843f]" strokeWidth={1.3} />
                          <span className="mt-[0.3cqi]">{time as string}</span>
                          <span className="text-[#6b5a43]">{label as string}</span>
                        </span>
                      );
                    })}
                  </span>
                  <span className="mt-[0.9cqi] flex gap-[0.8cqi] text-[1.1cqi]">
                    <span className="rounded-full bg-[#c4a468] px-[1.3cqi] py-[0.35cqi] text-[#2b2115]">{t.rsvp.yes}</span>
                    <span className="rounded-full border border-[#cdbb9c] px-[1.3cqi] py-[0.35cqi]">{t.rsvp.no}</span>
                  </span>
                </div>
              </Envelope>
            </div>
            <div className="absolute left-[18.8%] top-[16.3%] z-10 flex items-center gap-[0.9cqi] rounded-md border border-[#e6dccb] bg-[#fdfbf7] px-[1.3cqi] py-[0.8cqi] shadow-[0_6px_14px_rgb(70_50_30/0.12)]">
              <span className="font-heading text-[2.6cqi] font-semibold leading-none">27</span>
              <span className="text-[1.25cqi] leading-tight text-[#4a433c]">{w1}{rest.length > 0 && <><br />{rest.join(" ")}</>}</span>
            </div>

            <Paper className="left-[34.4%] top-[12%] bg-[#fbf8f2]">
              <Frame className="rounded-t-[999px] rounded-b-[2px] border-[#cfb684]">
                <Floral className="absolute -left-[6%] top-[4%] w-[52%] -scale-x-100" />
                <Floral className="absolute -right-[6%] bottom-[2%] w-[48%] rotate-180" />
                <span className="whitespace-pre-line text-[2.5cqi] font-light leading-[1.15] text-[#2a2622]">{c.couple.replace(" & ", "\n&\n")}</span>
                <span className="mt-[0.4cqi] text-[1.45cqi] text-[#5c534a]">• {c.t3} •</span>
              </Frame>
            </Paper>

            <Paper className="left-[57.1%] top-[17.5%] bg-[#fbf8f2]">
              <Frame className="justify-start rounded-t-[999px] rounded-b-[2px] border-[#cfb684] pt-[24%]">
                <Olive className="absolute -right-[4%] top-[6%] w-[34%]" />
                <Olive className="absolute -left-[4%] bottom-[2%] w-[36%] rotate-180" />
                <Cross className="size-[2.4cqi] text-[#b8955a]" strokeWidth={1.2} />
                <span className="text-[2cqi] font-light leading-snug text-[#2a2622]">{c.christening}</span>
                <Lines color="#ddd2c0" />
              </Frame>
            </Paper>

            <Paper className="left-[79.5%] top-[25.1%] overflow-hidden bg-[#5b1a2b] p-0">
              <svg viewBox="0 0 70 100" className="absolute inset-0 size-full" fill="#d6b678">
                {[[8, 10], [60, 14], [20, 30], [52, 40], [10, 66], [62, 72], [30, 90], [44, 8], [6, 46], [64, 92], [36, 22], [58, 58]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="0.8" />)}
                {[[14, 20], [56, 52], [22, 80], [66, 30]].map(([x, y]) => <path key={x} d={`M${x} ${y - 2}l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6Z`} />)}
                <path d="M2 4c6 2 8 6 6 10M68 84c-5-1-8 2-8 6" fill="none" stroke="#d6b678" strokeWidth="0.5" />
              </svg>
              <div className="relative flex h-full flex-col items-center justify-center px-[1.2cqi] text-center text-[#f0dcb0]">
                <span className="text-[2.6cqi] font-light leading-[1.2]">{c.birthday}</span>
                <span className="mt-[1.4cqi] w-[70%] text-[1.4cqi] leading-tight text-[#e2c992]">{c.birthdaySub}</span>
              </div>
            </Paper>

            <Paper className="left-[34.4%] top-[61%] bg-[#2c2a28]">
              <svg viewBox="0 0 120 176" preserveAspectRatio="none" className="absolute inset-[1.1cqi] size-[calc(100%-2.2cqi)]" fill="none" stroke="#c4a468" strokeWidth="0.7">
                <rect x="0.5" y="0.5" width="119" height="175" />
                <path d="M10 6H110L114 10V166L110 170H10L6 166V10Z" opacity="0.7" />
                <path d="M40 6 60 22 80 6M50 6 60 14 70 6" />
                <path d="M6 88l-4-5v10ZM114 88l4-5v10Z" fill="#c4a468" />
              </svg>
              <div className="relative flex h-full flex-col items-center justify-center px-[2cqi] text-center text-[#e1c98f]">
                <span className="text-[1.75cqi] leading-tight">{c.corporate}</span>
                <Lines color="rgb(196 164 104 / 0.45)" />
              </div>
            </Paper>

            <Paper className="left-[57.1%] top-[67%] bg-[#faf6ef]">
              <Frame className="border-[#cfb684] outline outline-1 -outline-offset-[0.7cqi] outline-[#e2d2b0]">
                <span className="text-[2.2cqi] font-light leading-tight text-[#2a2622]">{c.engagement}</span>
                <Flutes className="mt-[1.2cqi] w-[34%]" />
              </Frame>
            </Paper>

            <Paper className="left-[79.5%] top-[73.7%] bg-[#f2e4dd]">
              <Frame className="border-[#dcc2b6] text-[#6b5550]">
                <span className="text-[1.95cqi] font-light leading-tight">{c.grandpa}</span>
                <span className="text-[1.35cqi] text-[#8a6d63]">{c.grandpaSub}</span>
              </Frame>
            </Paper>
          </div>
        </div>
      </div>
    </section>
  );
}

const CARD_TYPES = ["wedding", "christening", "birthday", "corporate", "other"] as const;

/** Row of event cards under the hero; each starts that kind of invitation. */
export function EventCards({ t, href }: { t: Dict; href: string }) {
  const h = t.home;
  const deco: Record<(typeof CARD_TYPES)[number], React.ReactNode> = {
    wedding: (
      <>
        <Floral className="absolute left-3 top-1 w-20 -scale-x-100" />
        {/* shortcut: drawn stand-in for the mockup's couple photo; swap for a real photo in /public when one exists. */}
        <span className="absolute -right-3 top-4 h-[7rem] w-[4rem] rotate-[5deg] bg-white p-1 pb-4 shadow-[0_6px_14px_rgb(70_50_30/0.2)]">
          <span className="flex size-full items-center justify-center bg-gradient-to-b from-[#dfe3e2] via-[#b9a891] to-[#6f6250]">
            <Gem className="size-5 text-white/90" strokeWidth={1.2} />
          </span>
        </span>
      </>
    ),
    christening: (
      <svg aria-hidden viewBox="0 0 170 70" className="absolute inset-x-3 top-1" fill="none">
        <path d="M10 70C10 26 44 6 85 6s75 20 75 64" stroke={LINE} strokeWidth="1" />
        <g transform="translate(124 0)"><Olive className="h-12 w-12" /></g>
      </svg>
    ),
    birthday: (
      <>
        <svg aria-hidden viewBox="0 0 170 70" className="absolute inset-x-3 top-1" fill="none" stroke={GOLD} strokeWidth="0.9" strokeLinecap="round">
          <path d="M72 30v22M66 52h12" />
          <path d="M72 16c4 5 4 9 0 12-4-3-4-7 0-12Z" />
          {[[50, 30], [94, 22], [60, 14], [88, 44]].map(([x, y]) => <path key={x} d={`M${x} ${y - 3}v6M${x - 3} ${y}h6`} />)}
        </svg>
        <Floral className="absolute right-1 top-1 w-20" />
      </>
    ),
    corporate: (
      <svg aria-hidden viewBox="0 0 160 100" preserveAspectRatio="none" className="absolute inset-2 size-[calc(100%-1rem)]" fill="none" stroke={GOLD} strokeWidth="0.8">
        <path d="M8 0H152L160 8V92L152 100H8L0 92V8Z" />
        <path d="M14 6H146L154 14V86L146 94H14L6 86V14Z" opacity="0.55" />
      </svg>
    ),
    other: <Floral className="absolute right-1 top-1 w-24" color="#caa48f" />,
  };
  return (
    <section className="mx-auto max-w-[65rem] px-4 py-8 lg:px-0">
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        {CARD_TYPES.map((type) => {
          const [title, sub] = h.cards[type];
          const dark = type === "corporate";
          const open = type === "corporate" || type === "other";
          return (
            <div
              key={type}
              className={cn(
                "relative flex flex-col overflow-hidden rounded-lg border px-4 pb-4 pt-[4.25rem] shadow-[0_6px_16px_rgb(70_50_30/0.07)]",
                dark ? "border-[#2b2826] bg-[#2d2b29] text-[#f2e8d5]" : type === "other" ? "border-[#ecdcd3] bg-[#f4e7e0]" : "border-[#ece4d7] bg-[#fcf9f4]",
              )}
            >
              {deco[type]}
              <h2 className="relative whitespace-nowrap font-sans text-base font-medium leading-tight">{title}</h2>
              <p className={cn("relative mt-1 text-xs lg:whitespace-nowrap lg:text-[11.5px]", dark ? "text-[#d9ccb4]" : "text-[#5c534a]")}>{sub}</p>
              <Link
                href={href}
                className={cn(
                  "relative mt-3.5 inline-flex h-8 w-fit items-center gap-1.5 rounded-[4px] border px-3 text-[13px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  dark ? "border-[#4a4540] bg-[#45413d] text-[#f2e8d5] hover:border-gold" : "border-[#d8cbb5] bg-white/60 text-[#2a2622] hover:border-gold",
                )}
              >
                {open ? h.cardOpen : h.cardCta} <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
