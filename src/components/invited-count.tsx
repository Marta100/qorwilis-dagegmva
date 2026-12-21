"use client";
import { useState, useTransition } from "react";
import { setExpectedGuests } from "@/app/actions/events";
import { useI18n } from "@/lib/i18n/client";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Inline "invited in total" field on the no-reply card. */
export function InvitedCount({ eventId, value }: { eventId: string; value?: number }) {
  const { t } = useI18n();
  const toast = useToast();
  const [n, setN] = useState(value ? String(value) : "");
  const [pending, start] = useTransition();
  return (
    <form
      className="mt-2 flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await setExpectedGuests(eventId, Math.max(0, Math.round(Number(n) || 0)));
          toast(res.ok ? t.common.saved : t.common.error, res.ok ? "ok" : "error");
        });
      }}
    >
      <Input type="number" min={0} inputMode="numeric" value={n} onChange={(e) => setN(e.target.value)}
        aria-label={t.kpi.invited} placeholder={t.kpi.invited} className="h-9 min-w-0 flex-1 text-sm" />
      <Button type="submit" size="sm" variant="outline" disabled={pending || n === (value ? String(value) : "")} className="h-9">{t.common.save}</Button>
    </form>
  );
}
