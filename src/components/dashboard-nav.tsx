"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { CopyButton } from "@/components/copy-button";
import { useAutoClose } from "@/components/mobile-menu";
import { NativeSelect } from "@/components/ui/native-select";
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

export type Tab = { href: string; label: string; pro?: boolean; more?: boolean };

/** Main tabs in one row; the rest sit behind "more" so nothing hides off-screen. */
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
    <span className={cn("rounded-full px-1.5 text-xs font-bold", active ? "bg-white/25" : "bg-gold text-foreground")}>PRO</span>
  );

  return (
    <nav className="flex flex-wrap gap-1.5 print:hidden">
      {tabs.map((tab, i) => {
        if (tab.more) return null;
        const active = isActive(tab, i);
        return (
          <Link key={tab.href} href={tab.href} aria-current={active ? "page" : undefined} className={pill(active)}>
            {tab.label}
            {tab.pro && proBadge(active)}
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
              className={cn("flex min-h-11 items-center justify-between gap-2 rounded-xl px-3 text-sm", active ? "bg-champagne font-medium" : "hover:bg-muted")}
            >
              {tab.label}
              {tab.pro && proBadge(false)}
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
    <details ref={ref} className="relative">
      <summary className={cn(className, "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
        {label} <span aria-hidden>▾</span>
      </summary>
      <div className="absolute left-0 top-12 z-30 w-60 space-y-0.5 rounded-2xl border bg-card p-2 shadow-lg max-sm:fixed max-sm:inset-x-4 max-sm:top-auto max-sm:mt-1 max-sm:w-auto">{children}</div>
    </details>
  );
}

export function ShareBox({ url, title }: { url: string; title: string }) {
  const { t } = useI18n();
  const text = `${fmt(t.dash.shareMessage, { title })} ${url}`;
  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm md:flex-row md:items-center">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">🔗 {t.dash.shareTitle}</p>
        <p className="truncate font-mono text-sm text-muted-foreground">{url}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyButton text={url} label={`📋 ${t.dash.copyLink}`} toastText={t.common.copied} className="h-11" />
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center rounded-full border px-4 text-sm hover:bg-muted">
          {t.dash.whatsapp}
        </a>
        <a href={`viber://forward?text=${encodeURIComponent(text)}`} className="inline-flex h-11 items-center rounded-full border px-4 text-sm hover:bg-muted">
          {t.dash.viber}
        </a>
        <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center rounded-full border px-4 text-sm hover:bg-muted">
          {t.dash.openInvite} ↗
        </a>
      </div>
    </div>
  );
}
