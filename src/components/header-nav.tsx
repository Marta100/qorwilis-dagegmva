"use client";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { BusinessModal } from "@/components/business-modal";
import { Button, buttonVariants } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useI18n } from "@/lib/i18n/client";

const TYPES = ["wedding", "christening", "birthday", "engagement", "corporate", "other"] as const;
const item = "px-4 text-foreground hover:bg-transparent hover:text-primary";

function NavMenu({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger openOnHover delay={80} render={<Button type="button" variant="ghost" className={`${item} aria-expanded:bg-transparent`} />}>
        {label}
        <ChevronDown aria-hidden className="size-4 transition group-aria-expanded/button:rotate-180" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-64">{children}</DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Desktop navigation; phones use MobileMenu. */
export function HeaderNav({ createHref }: { createHref: string }) {
  const { t } = useI18n();
  // Outside the menu, which unmounts its items when it closes.
  const [business, setBusiness] = useState(false);
  const link = buttonVariants({ variant: "ghost", className: item });
  return (
    <nav className="ml-4 hidden items-center xl:flex">
      <Link href="/" className={link}>{t.nav.home}</Link>
      <NavMenu label={t.nav.events}>
        {TYPES.map((ty) => <DropdownMenuItem key={ty} render={<Link href={createHref} />}>{t.home.cards[ty]}</DropdownMenuItem>)}
      </NavMenu>
      <NavMenu label={t.nav.services}>
        <DropdownMenuItem render={<Link href="/vendors" />}>{t.nav.vendors}</DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/pricing" />}>{t.nav.pricing}</DropdownMenuItem>
        <DropdownMenuItem onClick={() => setBusiness(true)}>{t.nav.business}</DropdownMenuItem>
      </NavMenu>
      <Link href="#contact" className={link}>{t.nav.contact}</Link>
      <BusinessModal open={business} onClose={() => setBusiness(false)} />
    </nav>
  );
}
