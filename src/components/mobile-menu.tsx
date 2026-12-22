"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/** Phone menu on a native <details>. */
export function MobileMenu({ label, children }: { label: string; children: React.ReactNode }) {
  const ref = useAutoClose();
  return (
    <details ref={ref} className="group relative lg:hidden">
      <summary
        aria-label={label}
        className="flex size-11 cursor-pointer list-none items-center justify-center rounded-full border bg-card text-muted-foreground [&::-webkit-details-marker]:hidden"
      >
        <svg viewBox="0 0 24 24" aria-hidden className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </summary>
      <div className="absolute right-0 top-13 z-50 w-56 space-y-1 rounded-2xl border bg-card p-2 shadow-lg">{children}</div>
    </details>
  );
}

/** Ref for a <details> dropdown that closes on navigation, outside tap and Esc. */
export function useAutoClose() {
  const ref = useRef<HTMLDetailsElement>(null);
  const path = usePathname();
  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [path]);
  useEffect(() => {
    const close = (e: Event) => {
      const d = ref.current;
      if (!d?.open) return;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !d.contains(e.target as Node)) d.open = false;
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  return ref;
}
