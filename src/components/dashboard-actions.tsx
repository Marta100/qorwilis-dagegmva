"use client";
import { Check, X } from "lucide-react";
import { useState, useTransition } from "react";
import { deleteBudgetItem, deleteTask, requestPlanAction, toggleEventVendor, toggleTask, updateBudgetItem } from "@/app/actions/events";
import type { PlanId } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { succeeded, useToast, useUndoable } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Hides a row at once and deletes it on the server once the undo window closes. */
function useRemovable(text: string, commit: () => Promise<unknown>) {
  const undoable = useUndoable();
  const [gone, setGone] = useState(false);
  const remove = () => {
    setGone(true);
    undoable({ text, commit: () => succeeded(commit()), restore: () => setGone(false) });
  };
  return [gone, remove] as const;
}

export function ServiceItem({ eventId, vendorId, name, children }: { eventId: string; vendorId: string; name: string; children: React.ReactNode }) {
  const { t } = useI18n();
  const [gone, remove] = useRemovable(fmt(t.common.removedName, { name }), () => toggleEventVendor(eventId, vendorId));
  if (gone) return null;
  return (
    <li className="flex gap-3 rounded-xl border p-3">
      {children}
      <button
        type="button"
        aria-label={`${t.services.remove}: ${name}`}
        onClick={remove}
        className="h-11 self-start rounded-lg px-3 text-sm text-muted-foreground hover:bg-terracotta-soft hover:text-terracotta"
      >
        {t.services.remove}
      </button>
    </li>
  );
}

export function BudgetCell({ eventId, itemId, field, value, title }: { eventId: string; itemId: string; field: "planned" | "spent"; value: number; title: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  return (
    <div className="flex items-center justify-end gap-1.5">
      <span aria-hidden className={cn("text-sm text-sage-ink transition-opacity", saved ? "opacity-100" : "opacity-0")}><Check className="size-4" /></span>
      <Input
        type="number"
        inputMode="numeric"
        min={0}
        defaultValue={value}
        aria-label={`${field === "planned" ? t.budget.planned : t.budget.spent}: ${title}`}
        disabled={pending}
        onBlur={(e) => {
          const v = Number(e.target.value) || 0;
          if (v === value) return;
          start(async () => {
            if (await succeeded(updateBudgetItem(eventId, itemId, field, v))) {
              setSaved(true);
              setTimeout(() => setSaved(false), 2000);
            } else {
              e.target.value = String(value);
              toast(t.common.error, "error");
            }
          });
        }}
        className="h-11 w-full text-right tabular-nums sm:w-28"
      />
    </div>
  );
}

export function BudgetRow({ eventId, item, children }: { eventId: string; item: { _id: string; title: string }; children: React.ReactNode }) {
  const { t } = useI18n();
  const [gone, remove] = useRemovable(fmt(t.common.removedName, { name: item.title }), () => deleteBudgetItem(eventId, item._id));
  if (gone) return null;
  return (
    <tr className="max-sm:grid max-sm:grid-cols-[1fr_1fr_auto] max-sm:items-end max-sm:gap-x-2">
      {children}
      <td className="py-2 text-right">
        <button type="button" aria-label={`${t.common.delete}: ${item.title}`} onClick={remove} className="size-11 rounded-lg text-muted-foreground hover:bg-terracotta-soft hover:text-terracotta">
          <X aria-hidden className="size-4" />
        </button>
      </td>
    </tr>
  );
}

export function TaskRow({ eventId, task }: { eventId: string; task: { _id: string; title: string; done: boolean } }) {
  const { t } = useI18n();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [gone, remove] = useRemovable(fmt(t.common.removedName, { name: task.title }), () => deleteTask(eventId, task._id));
  if (gone) return null;
  return (
    <li className={cn("flex items-center gap-3 py-1", pending && "opacity-60")}>
      <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={task.done}
          onChange={() =>
            start(async () => {
              if (!(await succeeded(toggleTask(eventId, task._id)))) toast(t.common.error, "error");
            })
          }
          className="size-5 shrink-0 cursor-pointer accent-[var(--sage)]"
        />
        <span className={cn("text-sm", task.done && "text-muted-foreground line-through")}>{task.title}</span>
      </label>
      <button type="button" aria-label={`${t.common.delete}: ${task.title}`} onClick={remove} className="size-11 shrink-0 rounded-lg text-muted-foreground hover:bg-terracotta-soft hover:text-terracotta">
        <X aria-hidden className="size-4" />
      </button>
    </li>
  );
}

export function PlanRequestButton({ eventId, plan, label, variant = "default" }: { eventId: string; plan: PlanId | null; label: string; variant?: "default" | "outline" | "ghost" }) {
  const [pending, start] = useTransition();
  return (
    <Button type="button" variant={variant} disabled={pending} className="h-11 w-full rounded-full" onClick={() => start(() => requestPlanAction(eventId, plan))}>
      {label}
    </Button>
  );
}
