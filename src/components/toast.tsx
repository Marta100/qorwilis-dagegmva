"use client";
import { AlertTriangle, Check } from "lucide-react";
import { createContext, useCallback, useContext, useState } from "react";
import { useI18n } from "@/lib/i18n/client";

type Toast = { id: number; text: string; tone: "ok" | "error"; undo?: () => void };
type Undoable = (opts: { text: string; commit: () => Promise<boolean>; restore: () => void }) => void;

const Ctx = createContext<(text: string, tone?: Toast["tone"]) => void>(() => {});
const UndoCtx = createContext<Undoable>(() => {});

const UNDO_MS = 6000;

/** Resolves true when a server action finished and did not report `{ ok: false }`. */
export function succeeded(p: Promise<unknown>) {
  return p.then(
    (r) => !(r && typeof r === "object" && "ok" in r && r.ok === false),
    () => false,
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = useCallback((id: number) => setToasts((all) => all.filter((x) => x.id !== id)), []);

  const show = useCallback(
    (text: string, tone: Toast["tone"] = "ok") => {
      const id = Date.now() + Math.random();
      setToasts((all) => [...all, { id, text, tone }]);
      setTimeout(() => dismiss(id), tone === "error" ? 5000 : 2800);
    },
    [dismiss],
  );

  // The item disappears at once; the server delete runs only after the undo window closes.
  // shortcut: closing the tab inside the 6 s window drops the delete; add a server soft-delete if that matters.
  const undoable = useCallback<Undoable>(
    ({ text, commit, restore }) => {
      const id = Date.now() + Math.random();
      const timer = setTimeout(async () => {
        dismiss(id);
        if (!(await commit())) {
          restore();
          show(t.common.error, "error");
        }
      }, UNDO_MS);
      const undo = () => {
        clearTimeout(timer);
        dismiss(id);
        restore();
      };
      setToasts((all) => [...all, { id, text, tone: "ok", undo }]);
    },
    [dismiss, show, t.common.error],
  );

  return (
    <Ctx.Provider value={show}>
      <UndoCtx.Provider value={undoable}>
        {children}
        <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 print:hidden">
          {toasts.map((x) => (
            <div
              key={x.id}
              role={x.tone === "error" ? "alert" : "status"}
              className={`animate-in fade-in slide-in-from-bottom-2 flex items-center gap-3 rounded-full py-2.5 pl-5 text-sm font-medium shadow-lg ${x.undo ? "pointer-events-auto pr-2" : "pr-5"} ${
                x.tone === "ok" ? "bg-foreground text-background" : "bg-destructive text-destructive-foreground"
              }`}
            >
              <span>
                {x.tone === "ok" ? <Check aria-hidden className="mr-1.5 inline size-4 align-[-3px]" /> : <AlertTriangle aria-hidden className="mr-1.5 inline size-4 align-[-3px]" />}
                {x.text}
              </span>
              {x.undo && (
                <button type="button" onClick={x.undo} className="h-9 rounded-full bg-background/15 px-4 font-semibold underline-offset-2 hover:bg-background/25">
                  {t.common.undo}
                </button>
              )}
            </div>
          ))}
        </div>
      </UndoCtx.Provider>
    </Ctx.Provider>
  );
}

export function useToast() {
  return useContext(Ctx);
}

export function useUndoable() {
  return useContext(UndoCtx);
}
