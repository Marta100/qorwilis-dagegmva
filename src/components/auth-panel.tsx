import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";

/** Login and register frame: the form beside an arched photograph (computers only). */
export function AuthPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-20 px-4 py-14 lg:grid-cols-[26rem_1fr]">
      <div aria-hidden className="relative aspect-[3/4] overflow-hidden rounded-t-full max-lg:hidden">
        <Image src="/photos/bouquet.webp" alt="" fill sizes="(min-width: 1024px) 364px, 1px" className="object-cover" />
      </div>
      <div className="mx-auto w-full max-w-lg">
        <h1 className="mb-7 text-center text-4xl font-normal lg:text-left">{title}</h1>
        <Card><CardContent>{children}</CardContent></Card>
      </div>
    </div>
  );
}
