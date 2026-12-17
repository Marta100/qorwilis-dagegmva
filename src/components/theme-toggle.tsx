"use client";
import { useSyncExternalStore } from "react";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";

export const THEME_KEY = "gvewvie-theme";

/** Runs in <head> before paint so a dark-mode visitor never sees a white flash. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;

function subscribe(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
}
const isDark = () => document.documentElement.classList.contains("dark");

/** Sun / moon switch. The choice is kept in localStorage; with none saved the system setting decides. */
export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useI18n();
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  const toggle = () => {
    const next = !isDark();
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {}
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label={t.nav.darkMode}
      title={dark ? t.nav.lightMode : t.nav.darkMode}
      className={cn("flex size-11 shrink-0 items-center justify-center rounded-full border bg-card text-muted-foreground transition-colors hover:text-foreground", className)}
    >
      {/* Both icons render; CSS shows the right one, so server and client markup match. */}
      <svg viewBox="0 0 24 24" aria-hidden className="size-5 dark:hidden" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
      </svg>
      <svg viewBox="0 0 24 24" aria-hidden className="hidden size-5 text-gold dark:block" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
      </svg>
    </button>
  );
}
