"use client";
import { useCallback } from "react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/client";

const UNDO_MS = 6000;

/** Resolves true when a server action finished and did not report `{ ok: false }`. */
export function succeeded(p: Promise<unknown>) {
  return p.then(
    (r) => !(r && typeof r === "object" && "ok" in r && r.ok === false),
    () => false,
  );
}

function show(text: string, tone: "ok" | "error" = "ok") {
  if (tone === "error") toast.error(text, { duration: 5000 });
  else toast.success(text, { duration: 2800 });
}

export function useToast() {
  return show;
}

/**
 * The item disappears at once; the server delete runs only after the undo window closes.
 */
// shortcut: closing the tab inside the 6 s window drops the delete; add a server soft-delete if that matters.
export function useUndoable() {
  const { t } = useI18n();
  return useCallback(
    ({ text, commit, restore }: { text: string; commit: () => Promise<boolean>; restore: () => void }) => {
      const timer = setTimeout(async () => {
        toast.dismiss(id);
        if (!(await commit())) {
          restore();
          show(t.common.error, "error");
        }
      }, UNDO_MS);
      const id = toast.success(text, {
        duration: Infinity,
        action: {
          label: t.common.undo,
          onClick: () => {
            clearTimeout(timer);
            restore();
          },
        },
      });
    },
    [t.common.error, t.common.undo],
  );
}
