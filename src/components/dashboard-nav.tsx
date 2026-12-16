"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { CopyButton } from "@/components/copy-button";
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
      className="h-10 max-w-xs rounded-full bg-card pr-8 font-medium"
    >
      {events.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
      <option value="__new">{t.dash.newEvent}</option>
    </NativeSelect>
  );
}

export type Tab = { href: string; label: string; pro?: boolean };

export function TabNav({ tabs }: { tabs: Tab[] }) {
  const path = usePathname();
  return (
    <nav className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 print:hidden">
      {tabs.map((tab, i) => {
        const active = i === 0 ? path === tab.href : path.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm transition",
              active ? "bg-primary text-primary-foreground shadow-sm" : "bg-card hover:bg-champagne",
            )}
          >
            {tab.label}
            {tab.pro && <span className={cn("rounded-full px-1.5 text-[10px] font-bold", active ? "bg-white/25" : "bg-gold text-white")}>PRO</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function ShareBox({ url, title }: { url: string; title: string }) {
  const { t } = useI18n();
  const text = `${fmt(t.dash.shareMessage, { title })} ${url}`;
  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm md:flex-row md:items-center">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">🔗 {t.dash.shareTitle}</p>
        <p className="truncate font-mono text-xs text-muted-foreground">{url}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyButton text={url} label={`📋 ${t.dash.copyLink}`} toastText={t.common.copied} className="h-9" />
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center rounded-full border px-3 text-sm hover:bg-muted">
          {t.dash.whatsapp}
        </a>
        <a href={`viber://forward?text=${encodeURIComponent(text)}`} className="inline-flex h-9 items-center rounded-full border px-3 text-sm hover:bg-muted">
          {t.dash.viber}
        </a>
        <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center rounded-full border px-3 text-sm hover:bg-muted">
          {t.dash.openInvite} ↗
        </a>
      </div>
    </div>
  );
}
