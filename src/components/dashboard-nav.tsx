"use client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Bell, Calculator, CalendarDays, CheckSquare, FileImage, Inbox, LayoutDashboard, Tag, MessageSquareText, ClipboardList, Copy, ExternalLink, Images, Link2, Mail, QrCode, Share2, Star, Store, Users, Wallet,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { CopyButton } from "@/components/copy-button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/form-field";
import { validateMemberName } from "@/lib/validation";
import { cn } from "@/lib/utils";

export function EventSwitcher({ current, events }: { current: string; events: { id: string; title: string }[] }) {
  const { t } = useI18n();
  const router = useRouter();
  const path = usePathname();
  return (
    <NativeSelect
      aria-label={t.dash.switchEvent}
      value={current}
      onChange={(e) => {
        const v = e.target.value;
        if (v === "__new") router.push("/dashboard");
        else router.push(path.replace(`/dashboard/${current}`, `/dashboard/${v}`));
      }}
      className="w-full max-w-sm [&_select]:rounded-full [&_select]:bg-card [&_select]:font-medium"
    >
      {events.map((e) => <NativeSelectOption key={e.id} value={e.id}>{e.title}</NativeSelectOption>)}
      <NativeSelectOption value="__new">{t.dash.newEvent}</NativeSelectOption>
    </NativeSelect>
  );
}

const TAB_ICONS = {
  guests: Users, details: Mail, package: Calculator, summary: ClipboardList, services: Store,
  budget: Wallet, checklist: CheckSquare, album: Images, reminders: Bell, plan: Star,
  dashboard: LayoutDashboard, requests: Inbox, events: CalendarDays, replies: MessageSquareText, categories: Tag, files: FileImage,
};

export type Tab = { href: string; label: string; icon: keyof typeof TAB_ICONS; pro?: boolean; /** Shown behind the name when above 0. */ count?: number };

/** Every tab is top-level: one swipeable row on phones (no popover to clip), wrapped rows from md up. `vertical`: a side menu. */
export function TabNav({ tabs, label, vertical }: { tabs: Tab[]; label?: string; vertical?: boolean }) {
  const { t } = useI18n();
  const path = usePathname();
  const isActive = (tab: Tab, i: number) => (i === 0 ? path === tab.href : path.startsWith(tab.href));
  const activeRef = useRef<HTMLAnchorElement>(null);
  // Keep the open tab in view in the scrolling row (e.g. "plan" sits at the far end).
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [path]);

  return (
    <nav aria-label={label ?? t.nav.dashboard} className={vertical ? "flex flex-col gap-1" : "-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0 print:hidden"}>
      {tabs.map((tab, i) => {
        const active = isActive(tab, i);
        const Icon = TAB_ICONS[tab.icon];
        return (
          <Link
            key={tab.href}
            ref={active ? activeRef : undefined}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              buttonVariants({ variant: active ? "default" : "ghost", className: vertical ? "w-full justify-start px-4 text-left" : "px-5" }),
              !active && !vertical && "bg-card hover:bg-champagne",
            )}
          >
            <Icon aria-hidden />
            {tab.label}
            {tab.pro && <Badge variant="gold" className="min-h-6 px-2 py-0">PRO</Badge>}
            {!!tab.count && <Badge variant="destructive" className="ml-auto min-h-6 bg-destructive px-2 py-0 text-destructive-foreground">{tab.count}</Badge>}
          </Link>
        );
      })}
    </nav>
  );
}

const canShare = () => typeof navigator !== "undefined" && typeof navigator.share === "function";

export function ShareBox({ url: base, title, qr }: { url: string; title: string; qr: string }) {
  const { t } = useI18n();
  const [guest, setGuest] = useState("");
  const name = guest.trim();
  const badName = !!name && !!validateMemberName(name);
  // The QR code stays general: it is printed for everyone.
  const url = name && !badName ? `${base}?to=${encodeURIComponent(name)}` : base;
  const [qrOpen, setQrOpen] = useState(false);
  // Read on the client only, so server and first client render agree.
  const native = useSyncExternalStore(() => () => {}, canShare, () => false);
  const text = `${fmt(t.dash.shareMessage, { title })} ${url}`;
  const chip = buttonVariants({ variant: "outline" });
  return (
    <Card className="gap-5 px-(--card-spacing)">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-xl font-semibold"><Link2 aria-hidden className="size-5" /> {t.dash.shareTitle}</p>
        <p className="truncate font-mono text-sm text-muted-foreground">{url}</p>
      </div>
      <FormField label={t.dash.shareGuest} hint={badName ? t.rsvp.errors.letters : t.dash.shareGuestHint}>
        <Input value={guest} onChange={(ev) => setGuest(ev.target.value)} aria-invalid={badName} maxLength={80} />
      </FormField>
      <div className="flex flex-wrap gap-2">
        {native && (
          <Button type="button" onClick={() => navigator.share({ title, text: fmt(t.dash.shareMessage, { title }), url }).catch(() => {})}>
            <Share2 aria-hidden className="size-5" /> {t.dash.shareNative}
          </Button>
        )}
        <CopyButton text={url} label={t.dash.copyLink} icon={<Copy aria-hidden className="size-5" />} toastText={t.common.copied} variant={native ? "outline" : "default"} />
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className={chip}>
          {t.dash.whatsapp}
        </a>
        {/* viber:// only opens where the app usually is: phones and tablets. */}
        <a href={`viber://forward?text=${encodeURIComponent(text)}`} className={cn(chip, "hidden pointer-coarse:inline-flex")}>
          {t.dash.viber}
        </a>
        <Button type="button" variant="outline" onClick={() => setQrOpen(true)}>
          <QrCode aria-hidden className="size-5" /> {t.dash.qr}
        </Button>
        <a href={url} target="_blank" rel="noopener noreferrer" className={chip}>
          {t.dash.openInvite} <ExternalLink aria-hidden className="size-5" />
        </a>
      </div>
      <Modal open={qrOpen} onClose={() => setQrOpen(false)} title={t.dash.qrTitle}>
        <div className="space-y-4 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt={t.dash.qrTitle} className="mx-auto size-72 max-w-full rounded-xl border bg-white p-2" />
          <p className="text-sm text-muted-foreground">{t.dash.qrHint}</p>
          <a href={qr} download="gvewvie-invite-qr.png" className={buttonVariants()}>
            {t.dash.qrDownload}
          </a>
        </div>
      </Modal>
    </Card>
  );
}
