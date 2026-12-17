"use client";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import {
  Bell, Calculator, CheckSquare, ChevronDown, ClipboardList, Copy, ExternalLink, Images, Link2, Mail, QrCode, Share2, Star, Store, Users, Wallet,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { CopyButton } from "@/components/copy-button";
import { useAutoClose } from "@/components/mobile-menu";
import { NativeSelect } from "@/components/ui/native-select";
import { Modal } from "@/components/ui/modal";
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
      className="h-11 max-w-xs rounded-full bg-card pr-8 font-medium"
    >
      {events.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
      <option value="__new">{t.dash.newEvent}</option>
    </NativeSelect>
  );
}

const TAB_ICONS = {
  guests: Users, details: Mail, package: Calculator, summary: ClipboardList, services: Store,
  budget: Wallet, checklist: CheckSquare, album: Images, reminders: Bell, plan: Star,
};

export type Tab = { href: string; label: string; icon: keyof typeof TAB_ICONS; pro?: boolean; more?: boolean };

/** Wide screens show every tab; narrower ones keep the main four and put the rest behind "more". */
export function TabNav({ tabs, moreLabel }: { tabs: Tab[]; moreLabel: string }) {
  const path = usePathname();
  const isActive = (tab: Tab, i: number) => (i === 0 ? path === tab.href : path.startsWith(tab.href));
  const activeMore = tabs.find((tab, i) => tab.more && isActive(tab, i));
  const pill = (active: boolean) =>
    cn(
      "flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm transition",
      active ? "bg-primary text-primary-foreground shadow-sm" : "bg-card hover:bg-champagne",
    );
  const proBadge = (active: boolean) => (
    <span className={cn("rounded-full px-1.5 text-xs font-bold", active ? "bg-primary-foreground/25" : "bg-gold text-gold-foreground")}>PRO</span>
  );
  const label = (tab: Tab, active: boolean) => {
    const Icon = TAB_ICONS[tab.icon];
    return (
      <>
        <Icon aria-hidden className="size-4 shrink-0" />
        {tab.label}
        {tab.pro && proBadge(active)}
      </>
    );
  };

  return (
    <nav className="flex flex-wrap gap-1.5 print:hidden">
      {tabs.map((tab, i) => {
        const active = isActive(tab, i);
        return (
          <Link key={tab.href} href={tab.href} aria-current={active ? "page" : undefined} className={cn(pill(active), tab.more && "max-lg:hidden")}>
            {label(tab, active)}
          </Link>
        );
      })}
      <MoreMenu label={activeMore?.label ?? moreLabel} className={pill(!!activeMore)}>
        {tabs.map((tab, i) => {
          if (!tab.more) return null;
          const active = isActive(tab, i);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn("flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm", active ? "bg-champagne font-medium" : "hover:bg-muted")}
            >
              {label(tab, false)}
            </Link>
          );
        })}
      </MoreMenu>
    </nav>
  );
}

function MoreMenu({ label, className, children }: { label: string; className: string; children: React.ReactNode }) {
  const ref = useAutoClose();
  return (
    <details ref={ref} className="relative lg:hidden">
      <summary className={cn(className, "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
        {label} <ChevronDown aria-hidden className="size-4" />
      </summary>
      <div className="absolute left-0 top-12 z-30 w-60 space-y-0.5 rounded-2xl border bg-card p-2 shadow-lg max-sm:fixed max-sm:inset-x-4 max-sm:top-auto max-sm:mt-1 max-sm:w-auto">{children}</div>
    </details>
  );
}

const canShare = () => typeof navigator !== "undefined" && typeof navigator.share === "function";

export function ShareBox({ url, title, qr }: { url: string; title: string; qr: string }) {
  const { t } = useI18n();
  const [qrOpen, setQrOpen] = useState(false);
  // Read on the client only, so server and first client render agree.
  const native = useSyncExternalStore(() => () => {}, canShare, () => false);
  const text = `${fmt(t.dash.shareMessage, { title })} ${url}`;
  const chip = "inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-sm hover:bg-muted";
  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm md:flex-row md:items-center">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-sm font-semibold"><Link2 aria-hidden className="size-4" /> {t.dash.shareTitle}</p>
        <p className="truncate font-mono text-sm text-muted-foreground">{url}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {native && (
          <button type="button" onClick={() => navigator.share({ title, text: fmt(t.dash.shareMessage, { title }), url }).catch(() => {})} className={cn(chip, "border-primary bg-primary text-primary-foreground hover:bg-primary/90")}>
            <Share2 aria-hidden className="size-4" /> {t.dash.shareNative}
          </button>
        )}
        <CopyButton text={url} label={t.dash.copyLink} icon={<Copy aria-hidden className="size-4" />} toastText={t.common.copied} variant={native ? "outline" : "default"} className="h-11" />
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className={chip}>
          {t.dash.whatsapp}
        </a>
        {/* viber:// only opens where the app usually is: phones and tablets. */}
        <a href={`viber://forward?text=${encodeURIComponent(text)}`} className={cn(chip, "hidden pointer-coarse:inline-flex")}>
          {t.dash.viber}
        </a>
        <button type="button" onClick={() => setQrOpen(true)} className={chip}>
          <QrCode aria-hidden className="size-4" /> {t.dash.qr}
        </button>
        <a href={url} target="_blank" rel="noopener noreferrer" className={chip}>
          {t.dash.openInvite} <ExternalLink aria-hidden className="size-4" />
        </a>
      </div>
      <Modal open={qrOpen} onClose={() => setQrOpen(false)} title={t.dash.qrTitle}>
        <div className="space-y-4 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt={t.dash.qrTitle} className="mx-auto size-56 rounded-xl border bg-white p-2" />
          <p className="text-sm text-muted-foreground">{t.dash.qrHint}</p>
          <a href={qr} download="gvewvie-invite-qr.png" className="inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground">
            {t.dash.qrDownload}
          </a>
        </div>
      </Modal>
    </div>
  );
}
