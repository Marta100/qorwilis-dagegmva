"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { createInvitation } from "@/app/actions/wedding";
import { useI18n } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function NewInvitationForm({ disabled }: { disabled: boolean }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(createInvitation, undefined);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="space-y-3 rounded-xl border bg-card p-4">
      <p className="font-medium">{t.guests.addTitle}</p>
      <div className="grid gap-2 sm:grid-cols-[1fr_120px_auto]">
        <Input name="guestName" required maxLength={100} placeholder={t.guests.guestNamePlaceholder} aria-label={t.guests.guestName} disabled={disabled} />
        <Input name="maxPeople" type="number" min={1} max={20} defaultValue={2} aria-label={t.guests.maxPeople} title={t.guests.maxPeople} disabled={disabled} />
        <Button type="submit" disabled={disabled || pending}>{t.guests.create}</Button>
      </div>
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
    </form>
  );
}

export function ShareLink({ token, guestName }: { token: string; guestName: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const url = () => `${window.location.origin}/i/${token}`;
  return (
    <div className="flex gap-1">
      <Button
        type="button"
        size="xs"
        variant="outline"
        onClick={async () => {
          await navigator.clipboard.writeText(url());
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? `✓ ${t.common.copied}` : t.guests.copyLink}
      </Button>
      <Button
        type="button"
        size="xs"
        variant="outline"
        onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`${guestName}, ${url()}`)}`, "_blank", "noopener")}
      >
        {t.guests.shareWhatsapp}
      </Button>
    </div>
  );
}

export function ConfirmSubmit({ label, confirm }: { label: string; confirm: string }) {
  return (
    <Button
      type="submit"
      size="xs"
      variant="ghost"
      onClick={(e) => {
        if (!window.confirm(confirm)) e.preventDefault();
      }}
    >
      {label}
    </Button>
  );
}
