import Link from "next/link";
import { ArrowRight, Briefcase, Cake, CalendarDays, Cross, Gem, Gift, Headset, ListChecks, Mail, PenLine, Users, Wallet } from "lucide-react";
import { Envelope } from "@/components/envelope";
import type { Dict } from "@/lib/i18n";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const GOLD = "#c8a86c";

/** Botanical gold sprig, drawn for a top-left corner. */
export function CornerSprig({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 90 90" className={cn("pointer-events-none absolute", className)} fill="none" stroke={GOLD} strokeWidth="1.1" strokeLinecap="round">
      <path d="M6 84C12 54 32 26 78 8" />
      {[[18, 62, -60], [26, 50, 20], [36, 38, -70], [46, 30, 10], [58, 22, -80], [68, 14, 0]].map(([x, y, r]) => (
        <path key={x} d="M0 0c4-8 12-11 18-9-4 8-11 11-18 9Z" transform={`translate(${x} ${y}) rotate(${r})`} />
      ))}
    </svg>
  );
}

/** Horizontal leaf sprig used as a divider ornament. */
function Sprig({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 80 20" className={cn("h-4 w-16 shrink-0", className)} fill="none" stroke={GOLD} strokeWidth="1" strokeLinecap="round">
      <path d="M2 10h76" />
      {[14, 28, 42, 56].map((x) => (
        <g key={x}>
          <path d={`M${x} 10c3-6 9-8 13-7-3 6-8 8-13 7Z`} />
          <path d={`M${x} 10c3 6 9 8 13 7-3-6-8-8-13-7Z`} />
        </g>
      ))}
    </svg>
  );
}

/** Tall leafy branch for the left edges of the hero and CTA banner: gold leaves with a few wine ones. */
function Branch({ className }: { className?: string }) {
  const leaves = [[30, 250, -30, GOLD], [42, 222, 40, "#8a3a45"], [34, 196, -40, GOLD], [50, 170, 30, GOLD], [40, 146, -45, "#b88a6e"], [56, 120, 25, GOLD], [46, 96, -40, GOLD], [62, 72, 30, "#8a3a45"], [54, 50, -35, GOLD], [68, 28, 20, GOLD]] as const;
  return (
    <svg aria-hidden viewBox="0 0 100 280" className={cn("pointer-events-none absolute", className)} fill="none">
      <path d="M20 278C30 200 40 120 74 10" stroke="#b8955a" strokeWidth="1.2" />
      {leaves.map(([x, y, r, c]) => (
        <path key={y} d="M0 0c6-12 20-17 30-14-6 12-19 17-30 14Z" transform={`translate(${x} ${y}) rotate(${r})`} fill={c} fillOpacity="0.55" stroke={c} strokeWidth="0.6" />
      ))}
    </svg>
  );
}

/** A loose invitation card in the hero collage. Position and size come from `className`. */
function Paper({ className, children }: { className: string; children: React.ReactNode }) {
  return <div className={cn("motion-rise collage-card absolute aspect-[130/187] w-[20%] rounded-[5px] p-[1.1cqi] shadow-[0_10px_20px_rgb(70_50_30/0.14)]", className)}>{children}</div>;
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


/** Home hero: editorial headline and burgundy CTA on the left, a collage of invitations on the right. */
export function HomeHero({ t, href }: { t: Dict; href: string }) {
  const h = t.home;
  const c = h.collage;
  const [w1, ...rest] = c.confirmed.split(" ");
  return (
    <section className="relative overflow-hidden border-b border-[#e6dac4] bg-[linear-gradient(100deg,#f7f2e9,#f4eee3_55%,#efe5d5)]">
      <Branch className="-left-3 top-4 hidden h-[88%] w-24 md:block" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 pb-10 pt-14 md:pl-24 lg:h-[34rem] lg:grid-cols-2 lg:gap-10 lg:py-0 xl:h-[38rem] xl:pl-16">
        <div className="relative z-10">
          <h1 className="motion-rise text-wrap text-[clamp(2.125rem,1.6rem+1.6vw,2.875rem)] font-medium leading-[1.18] text-[#4a1521]">{h.heroTitle}</h1>
          <p className="motion-rise [--i:1] mt-6 max-w-[34rem] text-lg leading-relaxed sm:text-xl sm:leading-relaxed text-[#3a3935]">{h.heroText}</p>
          <Link href={href} className={buttonVariants({ size: "lg", className: "motion-rise [--i:2] mt-10 shadow-[0_8px_18px_rgb(74_21_33/0.25)]" })}>
            {h.ctaInvite} <ArrowRight aria-hidden className="transition-transform motion-safe:group-hover/button:translate-x-1" />
          </Link>
          <div aria-hidden className="mt-10 hidden items-center gap-2 sm:flex">
            <span className="h-px w-56 bg-gradient-to-r from-transparent to-[#c8a86c]/70" />
            <Sprig />
          </div>
        </div>
        {/* Collage: decorative, hidden from screen readers; bleeds off the right and bottom edges like the mockup. */}
        <div aria-hidden className="relative h-[19rem] select-none sm:h-[28rem] lg:h-full">
          <div className="@container absolute left-0 top-0 aspect-[648/418] w-[150%] sm:w-[118%] lg:w-[52.7rem] xl:w-[58.9rem]">
            <BlankEnvelope className="left-[43%] top-[-8%] w-[23%]" />
            <BlankEnvelope className="left-[11.5%] top-[77.5%] w-[20%]" />

            <div className="motion-rise collage-card [--i:1] absolute left-0 top-[11.5%] w-[31.2%]">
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
            <div className="motion-rise [--i:6] absolute right-[67%] top-[16.3%] z-10 whitespace-nowrap flex items-center gap-[0.9cqi] rounded-md border border-[#e6dccb] bg-[#fdfbf7] px-[1.3cqi] py-[0.8cqi] shadow-[0_6px_14px_rgb(70_50_30/0.12)]">
              <span className="font-heading text-[2.6cqi] font-semibold leading-none">27</span>
              <span className="text-[1.25cqi] leading-tight text-[#4a433c]">{w1}{rest.length > 0 && <><br />{rest.join(" ")}</>}</span>
            </div>

            <Paper className="[--i:2] left-[34.4%] top-[12%] bg-[#fbf8f2]">
              <Frame className="rounded-t-[999px] rounded-b-[2px] border-[#cfb684]">
                <Floral className="absolute -left-[6%] top-[4%] w-[52%] -scale-x-100" />
                <Floral className="absolute -right-[6%] bottom-[2%] w-[48%] rotate-180" />
                <span className="whitespace-pre-line text-[2.5cqi] font-light leading-[1.15] text-[#2a2622]">{c.couple.replace(" & ", "\n&\n")}</span>
                <span className="mt-[0.4cqi] text-[1.45cqi] text-[#5c534a]">• {c.t3} •</span>
              </Frame>
            </Paper>

            <Paper className="[--i:3] left-[57.1%] top-[17.5%] bg-[#fbf8f2]">
              <Frame className="justify-start rounded-t-[999px] rounded-b-[2px] border-[#cfb684] pt-[24%]">
                <Olive className="absolute -right-[4%] top-[6%] w-[34%]" />
                <Olive className="absolute -left-[4%] bottom-[2%] w-[36%] rotate-180" />
                <Cross className="size-[2.4cqi] text-[#b8955a]" strokeWidth={1.2} />
                <span className="text-[2cqi] font-light leading-snug text-[#2a2622]">{c.christening}</span>
                <Lines color="#ddd2c0" />
              </Frame>
            </Paper>

            <Paper className="[--i:4] left-[79.5%] top-[25.1%] overflow-hidden bg-[#5b1a2b] p-0">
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

            <Paper className="[--i:4] left-[34.4%] top-[61%] bg-[#2c2a28]">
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

            <Paper className="[--i:5] left-[57.1%] top-[67%] bg-[#faf6ef]">
              <Frame className="border-[#cfb684] outline outline-1 -outline-offset-[0.7cqi] outline-[#e2d2b0]">
                <span className="text-[2.2cqi] font-light leading-tight text-[#2a2622]">{c.engagement}</span>
                <Flutes className="mt-[1.2cqi] w-[34%]" />
              </Frame>
            </Paper>

            <Paper className="[--i:6] left-[79.5%] top-[73.7%] bg-[#f2e4dd]">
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

/** Two interlocked rings. */
function Rings({ className }: { className?: string; strokeWidth?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.2">
      <circle cx="9" cy="13" r="6" />
      <circle cx="15" cy="13" r="6" />
    </svg>
  );
}

const TYPES = [
  ["wedding", Rings],
  ["christening", Cross],
  ["birthday", Cake],
  ["engagement", Gem],
  ["corporate", Briefcase],
  ["other", Gift],
] as const;

/** Centered section heading between two gold hairlines with sprigs. */
function SectionTitle({ title, text, id }: { title: string; text: string; id?: string }) {
  return (
    <div className="text-center">
      <div className="flex items-center justify-center gap-3">
        <span aria-hidden className="hidden h-px max-w-48 flex-1 bg-gradient-to-r from-transparent to-[#c8a86c]/70 sm:block" />
        <Sprig className="hidden -scale-x-100 sm:block" />
        <h2 id={id} className="text-3xl font-medium leading-tight text-[#4a1521]">{title}</h2>
        <Sprig className="hidden sm:block" />
        <span aria-hidden className="hidden h-px max-w-48 flex-1 bg-gradient-to-l from-transparent to-[#c8a86c]/70 sm:block" />
      </div>
      <p className="mt-3 text-lg text-[#5a5752]">{text}</p>
    </div>
  );
}

/** "What are you planning?": six event cards, each starts that kind of event. */
export function EventCards({ t, href }: { t: Dict; href: string }) {
  const h = t.home;
  return (
    <section id="events" aria-labelledby="events-title" className="mx-auto max-w-7xl scroll-mt-20 px-4 pt-20 sm:px-6">
      <SectionTitle id="events-title" title={h.eventsTitle} text={h.eventsText} />
      <ul className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
        {TYPES.map(([type, Icon], i) => (
          <li key={type} className="scroll-rise">
            <Link
              href={href}
              className="group relative flex h-full flex-col items-center overflow-hidden rounded-2xl border border-[#e3d4b6] bg-[#faf8f4] px-1.5 pb-7 pt-10 text-center shadow-[0_8px_22px_rgb(74_21_33/0.06)] transition duration-300 ease-out motion-safe:hover:-translate-y-1.5 sm:px-6 sm:pb-9 sm:pt-12 hover:border-[#c8a86c] hover:shadow-[0_18px_34px_rgb(74_21_33/0.13)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <CornerSprig className="left-2 top-2 size-14 sm:size-20 opacity-80" />
              {i % 2 === 1 && <CornerSprig className="bottom-2 right-2 size-14 sm:size-20 rotate-180 opacity-80" />}
              <Icon className="size-14 sm:size-18 text-[#9b7d45]" strokeWidth={1.2} />
              <span className="mt-6 flex min-h-14 max-w-full flex-col justify-center break-words text-sm font-medium leading-snug sm:font-heading sm:text-2xl text-[#212421]">
                {h.cards[type]}
                {type === "corporate" && <span className="font-sans text-sm font-normal text-[#5a5752] sm:mt-1 sm:text-base">{h.corporateSub}</span>}
              </span>
              <span aria-hidden className="mt-5 flex size-12 items-center justify-center rounded-full border border-[#d9c7a3] text-[#4a1521] transition group-hover:border-[#5d1a29] group-hover:bg-[#5d1a29] group-hover:text-[#faf8f4]">
                <ArrowRight className="size-5 transition-transform duration-300 motion-safe:group-hover:translate-x-0.5" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const STRIP_ICONS = [CalendarDays, Users, Wallet, ListChecks, Mail, Headset];

/** Benefits strip and the closing CTA banner. */
export function HomeStrip({ t, href }: { t: Dict; href: string }) {
  const h = t.home;
  return (
    <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
      <ul className="grid gap-x-6 gap-y-7 border-y border-[#e6dac4] py-9 sm:grid-cols-2 lg:grid-cols-3">
        {h.strip.map((label, i) => {
          const Icon = STRIP_ICONS[i];
          return (
            <li key={label} className="flex items-center gap-4 text-lg text-[#3a3935] lg:justify-center">
              <Icon aria-hidden className="size-9 shrink-0 text-[#9b7d45]" strokeWidth={1.2} />
              {label}
            </li>
          );
        })}
      </ul>

      <Card className="relative mt-16 overflow-hidden border-[#dccaa6] bg-[linear-gradient(90deg,#f0e4d2,#f7f1e7_50%,#f0e4d2)] px-6 py-12 shadow-[0_10px_26px_rgb(74_21_33/0.07)] sm:py-16 md:px-32">
        <Branch className="-left-2 -top-6 hidden h-48 w-20 rotate-[-30deg] md:block" />
        <Branch className="-right-2 -top-6 hidden h-48 w-20 rotate-[30deg] -scale-x-100 md:block" />
        <div className="relative flex flex-col items-center justify-between gap-8 text-center lg:flex-row lg:text-left">
          <div>
            <h2 className="text-3xl font-medium leading-tight text-[#4a1521]">{h.ctaTitle}</h2>
            <p className="mt-3 text-lg text-[#3a3935]">{h.ctaText}</p>
          </div>
          <Link href={href} className={buttonVariants({ size: "lg", className: "shadow-[0_8px_18px_rgb(74_21_33/0.25)]" })}>
            {h.ctaButton} <ArrowRight aria-hidden />
          </Link>
        </div>
      </Card>
    </section>
  );
}
