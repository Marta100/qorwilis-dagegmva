"use client";
import { useTransition } from "react";
import { deleteBudgetItem, deleteTask, requestPlanAction, toggleEventVendor, toggleTask, updateBudgetItem } from "@/app/actions/events";
import type { PlanId } from "@/lib/config";
import { useI18n } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function RemoveServiceButton({ eventId, vendorId }: { eventId: string; vendorId: string }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} onClick={() => start(async () => void (await toggleEventVendor(eventId, vendorId)))}
      className="self-start rounded-lg px-2 py-1 text-xs text-muted-foreground hover:bg-terracotta-soft hover:text-terracotta">
      {t.services.remove}
    </button>
  );
}

export function BudgetCell({ eventId, itemId, field, value }: { eventId: string; itemId: string; field: "planned" | "spent"; value: number }) {
  const [pending, start] = useTransition();
  return (
    <Input
      type="number"
      min={0}
      defaultValue={value}
      aria-label={field}
      disabled={pending}
      onBlur={(e) => {
        const v = Number(e.target.value) || 0;
        if (v !== value) start(() => updateBudgetItem(eventId, itemId, field, v));
      }}
      className="h-9 w-28 text-right"
    />
  );
}

export function DeleteBudgetButton({ eventId, itemId }: { eventId: string; itemId: string }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} aria-label={t.common.delete} onClick={() => start(() => deleteBudgetItem(eventId, itemId))} className="rounded px-2 text-muted-foreground hover:text-terracotta">
      ✕
    </button>
  );
}

export function TaskRow({ eventId, task }: { eventId: string; task: { _id: string; title: string; done: boolean } }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  return (
    <li className={cn("flex items-center gap-3 py-2", pending && "opacity-60")}>
      <input
        type="checkbox"
        checked={task.done}
        onChange={() => start(() => toggleTask(eventId, task._id))}
        aria-label={task.title}
        className="size-5 shrink-0 cursor-pointer accent-[var(--sage)]"
      />
      <span className={cn("flex-1 text-sm", task.done && "text-muted-foreground line-through")}>{task.title}</span>
      <button type="button" aria-label={t.common.delete} onClick={() => start(() => deleteTask(eventId, task._id))} className="rounded px-2 text-muted-foreground hover:text-terracotta">
        ✕
      </button>
    </li>
  );
}

export function PlanRequestButton({ eventId, plan, label, variant = "default" }: { eventId: string; plan: PlanId | null; label: string; variant?: "default" | "outline" | "ghost" }) {
  const [pending, start] = useTransition();
  return (
    <Button type="button" variant={variant} disabled={pending} className="h-10 w-full rounded-full" onClick={() => start(() => requestPlanAction(eventId, plan))}>
      {label}
    </Button>
  );
}
