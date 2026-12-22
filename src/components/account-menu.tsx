"use client";
import Link from "next/link";
import { useAutoClose } from "@/components/mobile-menu";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Header greeting as a "personal account" dropdown: name, email, the user's home page and sign out.
 * Only display fields come in as props (never the user document), so nothing sensitive reaches the client.
 */
export function AccountMenu({ greeting, name, email, label, emailLabel, homeHref, homeLabel, logoutLabel, logout, className }: {
  greeting: string;
  name: string;
  email?: string;
  label: string;
  emailLabel: string;
  homeHref: string;
  homeLabel: string;
  logoutLabel: string;
  logout: () => Promise<void>;
  className?: string;
}) {
  const ref = useAutoClose();
  return (
    <details ref={ref} className={cn("relative min-w-0", className)}>
      <summary
        title={label}
        className="flex h-11 min-w-0 cursor-pointer list-none items-center gap-2 rounded-full pr-1 text-left text-[13px] leading-tight text-foreground hover:text-[#5d1a29] [&::-webkit-details-marker]:hidden"
      >
        <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[#c8a86c] bg-[#efe3cb] font-heading text-base text-[#4a1521]">
          {name.trim().charAt(0).toUpperCase()}
        </span>
        <span className="hidden max-w-[8.5rem] min-w-0 sm:block"><span className="line-clamp-2">{greeting}</span></span>
        <svg viewBox="0 0 24 24" aria-hidden className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m6 9 6 6 6-6" /></svg>
      </summary>
      {/* Phones: full-width under the header; larger screens: anchored under the greeting. */}
      <div className="fixed inset-x-4 top-16 z-50 rounded-2xl border bg-popover p-4 text-popover-foreground shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-1 sm:w-72">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <div className="mt-3 flex items-center gap-3">
          <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">
            {name.trim().charAt(0).toUpperCase()}
          </span>
          <p className="min-w-0 truncate font-semibold">{name}</p>
        </div>
        {email && (
          <div className="mt-3 rounded-xl bg-muted px-3 py-2 text-sm">
            <p className="text-xs text-muted-foreground">{emailLabel}</p>
            <p className="truncate">{email}</p>
          </div>
        )}
        <div className="mt-3 space-y-1">
          <Link href={homeHref} className={cn(buttonVariants(), "h-11 w-full rounded-xl")}>{homeLabel}</Link>
          <form action={logout}>
            <button className={buttonVariants({ variant: "ghost", className: "h-11 w-full" })}>{logoutLabel}</button>
          </form>
        </div>
      </div>
    </details>
  );
}
