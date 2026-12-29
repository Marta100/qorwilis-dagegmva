"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, ChevronDown, LayoutDashboard, LogOut, Trash2 } from "lucide-react";
import { startTransition, useState, useTransition } from "react";
import { removeProfilePhoto } from "@/app/actions/auth";
import { succeeded, useToast } from "@/components/toast";
import { ImageUploader } from "@/components/uploader";
import { useI18n } from "@/lib/i18n/client";
import { Modal } from "@/components/ui/modal";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

/**
 * Header greeting as a "personal account" dropdown: name, email, the user's home page and sign out.
 * Only display fields come in as props (never the user document), so nothing sensitive reaches the client.
 */
export function AccountMenu({ greeting, name, email, photoUrl, canEditPhoto, label, emailLabel, homeHref, homeLabel, logoutLabel, logout, className }: {
  greeting: string;
  name: string;
  email?: string;
  photoUrl?: string;
  canEditPhoto: boolean;
  label: string;
  emailLabel: string;
  homeHref: string;
  homeLabel: string;
  logoutLabel: string;
  logout: () => Promise<void>;
  className?: string;
}) {
  const initial = name.trim().charAt(0).toUpperCase();
  const { t } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const [photoOpen, setPhotoOpen] = useState(false);
  const [removing, startRemoving] = useTransition();
  const photo = photoUrl && <AvatarImage src={photoUrl} alt="" />;
  const remove = () =>
    startRemoving(async () => {
      if (await succeeded(removeProfilePhoto())) toast(t.common.removed);
      else toast(t.common.error, "error");
    });
  return (
    <>
    <DropdownMenu>
      <DropdownMenuTrigger title={label} aria-label={label} render={<Button type="button" variant="ghost" className={cn("shrink-0 px-1 pr-3", className)} />}>
        <Avatar>{photo}<AvatarFallback>{initial}</AvatarFallback></Avatar>
        <span className="hidden max-w-44 truncate sm:max-md:block lg:max-xl:block">{greeting}</span>
        <ChevronDown aria-hidden className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="flex items-center gap-4 p-4">
          <Avatar size="lg">{photo}<AvatarFallback className="bg-primary text-primary-foreground">{initial}</AvatarFallback></Avatar>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{name}</p>
            {email && <p className="truncate text-sm text-muted-foreground"><span className="sr-only">{emailLabel}: </span>{email}</p>}
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href={homeHref} />}><LayoutDashboard aria-hidden className="size-5" /> {homeLabel}</DropdownMenuItem>
        {canEditPhoto && <DropdownMenuItem onClick={() => setPhotoOpen(true)}><Camera aria-hidden className="size-5" /> {t.nav.photo}</DropdownMenuItem>}
        <DropdownMenuItem onClick={() => startTransition(logout)}><LogOut aria-hidden className="size-5" /> {logoutLabel}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    <Modal open={photoOpen} onClose={() => setPhotoOpen(false)} title={t.nav.photo}>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar size="lg">{photo}<AvatarFallback>{initial}</AvatarFallback></Avatar>
        <ImageUploader endpoint="/api/upload/profile" max={512} onUploaded={() => { toast(t.common.saved); router.refresh(); }} />
        {photoUrl && <Button type="button" variant="ghost" disabled={removing} onClick={remove}><Trash2 aria-hidden /> {t.nav.photoRemove}</Button>}
      </div>
    </Modal>
    </>
  );
}
