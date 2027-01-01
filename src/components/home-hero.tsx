import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Bird, Briefcase, Cake, CalendarDays, Headset, ListChecks, Mail, Sparkle, Users, Wallet } from "lucide-react";
import type { Dict } from "@/lib/i18n";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Cloth-like edge between a dark band and the cream below it. Sits at the bottom of a `relative` parent. */
export function ClothEdge({ flip }: { flip?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 1440 90" preserveAspectRatio="none" className={cn("pointer-events-none absolute inset-x-0 -bottom-px h-8 w-full fill-(--page) sm:h-14 lg:h-20", flip && "-scale-x-100")}>
      <path d="M0 90V26C150 78 330 88 560 66 800 42 960 60 1140 74c120 9 220 4 300-14v30Z" />
    </svg>
  );
}

/** Home hero: the laid table fills the band, deep green falls over its left side and carries the headline. */
export function HomeHero({ t, href }: { t: Dict; href: string }) {
  const h = t.home;
  return (
    <section className="on-dark relative isolate overflow-hidden bg-background text-foreground">
      {/* Phones: photo under the text. Computers: photo behind it. */}
      <div className="absolute inset-x-0 bottom-0 -z-10 h-72 sm:h-96 lg:inset-0 lg:h-auto">
        <Image src="/photos/hero.webp" alt="" fill preload fetchPriority="high" sizes="(min-width: 1024px) 100vw, 1250px" className="hero-photo object-cover object-[82%_50%] lg:object-[72%_60%]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,var(--background),transparent_45%)] lg:bg-[linear-gradient(90deg,var(--background)_8%,rgb(15_38_30/0.92)_36%,rgb(15_38_30/0.5)_53%,transparent_70%)]" />
      </div>
      <div className="mx-auto flex max-w-7xl flex-col px-4 pb-80 pt-14 sm:px-6 sm:pb-[25rem] lg:min-h-[42rem] lg:justify-center lg:pb-28 lg:pt-16">
        <h1 className="motion-rise max-w-[46rem] text-[clamp(2.125rem,1.5rem+2.2vw,3.375rem)] font-normal leading-[1.16]">{h.heroTitle}</h1>
        <p className="motion-rise [--i:1] mt-6 max-w-[30rem] text-lg leading-relaxed text-foreground/90 sm:text-xl sm:leading-relaxed">{h.heroText}</p>
        <div className="motion-rise [--i:2] mt-9 flex flex-wrap items-center gap-3">
          <Link href={href} className={buttonVariants({ size: "lg" })}>
            {h.ctaInvite} <ArrowRight aria-hidden className="transition-transform motion-safe:group-hover/button:translate-x-1" />
          </Link>
          <Link href="#how" className={buttonVariants({ variant: "outline", size: "lg" })}>{h.howTitle}</Link>
        </div>
      </div>
      <ClothEdge />
    </section>
  );
}

const STRIP_ICONS = [CalendarDays, Users, Wallet, ListChecks, Mail, Headset];

/** Benefits strip right under the hero. */
export function HomeStrip({ t }: { t: Dict }) {
  return (
    <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-y-7 px-4 py-8 sm:grid-cols-3 sm:px-6 lg:grid-cols-6">
      {t.home.strip.map((label, i) => {
        const Icon = STRIP_ICONS[i];
        return (
          <li key={label} className="flex flex-col items-center gap-2.5 px-3 text-center text-sm font-medium leading-snug lg:[&:not(:first-child)]:border-l lg:[&:not(:first-child)]:border-input/40">
            <Icon aria-hidden className="size-8 text-primary" strokeWidth={1.3} />
            {label}
          </li>
        );
      })}
    </ul>
  );
}

/** Two interlocked rings. */
function Rings({ className }: { className?: string; strokeWidth?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.3">
      <circle cx="9" cy="12" r="6" />
      <circle cx="15" cy="12" r="6" />
    </svg>
  );
}

const TYPES = [
  ["wedding", Rings],
  ["christening", Bird],
  ["birthday", Cake],
  ["corporate", Briefcase],
  ["other", Sparkle],
] as const;

/** "What are you planning?": five arched photographs, each starts that kind of event. */
export function EventCards({ t, href }: { t: Dict; href: string }) {
  const h = t.home;
  return (
    <section id="events" aria-labelledby="events-title" className="mx-auto max-w-7xl scroll-mt-20 px-4 pt-12 sm:px-6 lg:pt-16">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <h2 id="events-title" className="text-4xl font-normal leading-tight">{h.eventsTitle}</h2>
        <p className="text-lg text-muted-foreground">{h.eventsText}</p>
      </div>
      <ul className="mt-9 flex flex-wrap justify-center gap-x-4 gap-y-6">
        {TYPES.map(([type, Icon]) => (
          <li key={type} className="scroll-rise w-[calc((100%-1rem)/2)] sm:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-4rem)/5)]">
            <Link
              href={href}
              className="on-dark group relative flex aspect-[230/300] flex-col justify-end overflow-hidden rounded-t-full bg-background px-3 pb-4 text-center text-foreground shadow-[0_10px_24px_rgb(40_30_15/0.16)] transition duration-300 ease-out hover:shadow-[0_18px_34px_rgb(40_30_15/0.26)] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-gold motion-safe:hover:-translate-y-1.5"
            >
              <Image src={`/photos/${type}.webp`} alt="" fill sizes="(min-width: 1024px) 240px, (min-width: 640px) 33vw, 50vw" className="object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-105" />
              <span aria-hidden className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-[#0f261e] from-15% via-[#0f261e]/70 via-45% to-transparent" />
              <span className="relative flex min-h-24 flex-col items-center justify-end gap-1.5">
                <Icon className="size-7 text-gold" strokeWidth={1.3} />
                <span className="font-heading text-base leading-snug sm:text-lg sm:leading-snug">{h.cards[type]}</span>
                {type === "corporate" && <span className="text-xs leading-snug">{h.corporateSub}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Why us: the invitation photograph on the left, what it does for the host on the right. */
export function HomeFeatures({ t, rows }: { t: Dict; rows: { title: string; text: string; demo: React.ReactNode }[] }) {
  const h = t.home;
  return (
    <section className="mx-auto grid max-w-7xl items-center gap-x-20 gap-y-12 px-4 py-20 sm:px-6 lg:grid-cols-[30rem_1fr]">
      <div className="relative mx-auto aspect-[5/4] w-full max-w-xl lg:aspect-square overflow-hidden rounded-t-[6rem] rounded-b-2xl shadow-[0_18px_34px_rgb(40_30_15/0.18)] lg:rounded-t-[10rem]">
        <Image src="/photos/invitation.webp" alt="" fill sizes="(min-width: 1024px) 420px, (min-width: 640px) 576px, 100vw" className="object-cover" />
      </div>
      <div>
        <h2 className="text-4xl font-normal leading-tight">{h.featuresTitle}</h2>
        <ul className="mt-6 divide-y divide-input/30 border-y border-input/30">
          {rows.map(({ title, text, demo }) => (
            <li key={title} className="grid gap-x-10 gap-y-4 py-6 md:grid-cols-[1fr_17rem] md:items-center">
              <div>
                <h3 className="text-xl font-medium leading-snug">{title}</h3>
                <p className="mt-1.5 text-muted-foreground">{text}</p>
              </div>
              <div className="min-w-0 md:justify-self-end">{demo}</div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
