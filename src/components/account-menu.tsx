"use client";
import Link from "next/link";
import { ChevronDown, LayoutDashboard, LogOut } from "lucide-react";
import { startTransition } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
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
  const initial = name.trim().charAt(0).toUpperCase();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger title={label} aria-label={label} render={<Button type="button" variant="ghost" className={cn("shrink-0 px-1 pr-3", className)} />}>
        <Avatar><AvatarFallback>{initial}</AvatarFallback></Avatar>
        <span className="hidden max-w-44 truncate sm:max-md:block lg:max-xl:block">{greeting}</span>
        <ChevronDown aria-hidden className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="flex items-center gap-4 p-4">
          <Avatar size="lg"><AvatarFallback className="bg-primary text-primary-foreground">{initial}</AvatarFallback></Avatar>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{name}</p>
            {email && <p className="truncate text-sm text-muted-foreground"><span className="sr-only">{emailLabel}: </span>{email}</p>}
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href={homeHref} />}><LayoutDashboard aria-hidden className="size-5" /> {homeLabel}</DropdownMenuItem>
        <DropdownMenuItem onClick={() => startTransition(logout)}><LogOut aria-hidden className="size-5" /> {logoutLabel}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
