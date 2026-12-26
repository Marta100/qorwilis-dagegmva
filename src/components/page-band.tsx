import Image from "next/image";
import { ClothEdge } from "@/components/home-hero";

/** Dark title band for public pages, with the table photograph on its right side. */
export function PageBand({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="on-dark relative isolate overflow-hidden bg-background text-foreground">
      <div aria-hidden className="absolute inset-y-0 right-0 -z-10 w-3/5 max-md:hidden">
        <Image src="/photos/hero.webp" alt="" fill preload sizes="60vw" className="object-cover object-[80%_55%]" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,var(--background),rgb(15_38_30/0.55)_45%,rgb(15_38_30/0.15))]" />
      </div>
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-12 sm:px-6 lg:pb-28 lg:pt-16">
        <h1 className="text-4xl font-normal">{title}</h1>
        <div className="mt-3 max-w-2xl space-y-1 text-lg text-foreground/90">{children}</div>
      </div>
      <ClothEdge />
    </section>
  );
}
