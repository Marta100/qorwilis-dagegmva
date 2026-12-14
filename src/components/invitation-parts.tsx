"use client";
import { useActionState, useState } from "react";
import { submitGiftNote, submitRsvp } from "@/app/actions/rsvp";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Current = { status: "pending" | "yes" | "no"; attending: number; message: string };

export function RsvpForm({
  token,
  maxPeople,
  current,
  open,
  deadlineLabel,
  preview,
}: {
  token: string;
  maxPeople: number;
  current: Current;
  open: boolean;
  deadlineLabel?: string;
  preview?: boolean;
}) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(submitRsvp.bind(null, token), undefined);
  const [status, setStatus] = useState<"yes" | "no" | null>(current.status === "pending" ? null : current.status);
  const [editing, setEditing] = useState(current.status === "pending");

  const answered = (state?.ok || current.status !== "pending") && !editing;
  if (answered) {
    return (
      <div className="space-y-3 text-center">
        <p className="font-heading text-2xl">{status === "yes" ? t.invite.thanksYes : t.invite.thanksNo}</p>
        {open && deadlineLabel && <p className="text-sm opacity-75">{fmt(t.invite.changeUntil, { date: deadlineLabel })}</p>}
        {open && <Button type="button" variant="outline" onClick={() => setEditing(true)}>{t.invite.change}</Button>}
      </div>
    );
  }
  if (!open) return <p className="text-center">{t.invite.deadlinePassed}</p>;

  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (preview) e.preventDefault();
        else setEditing(false);
      }}
      className="space-y-4"
    >
      <p className="text-center font-medium">{t.invite.rsvpQuestion}</p>
      <input type="hidden" name="status" value={status ?? ""} />
      <div className="grid gap-2 sm:grid-cols-2">
        {(["yes", "no"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatus(s)}
            className={cn(
              "rounded-lg border p-3 text-sm transition",
              status === s ? "border-[var(--tpl-accent)] bg-white/70 font-semibold" : "bg-white/40 hover:bg-white/60",
            )}
          >
            {s === "yes" ? `🥂 ${t.invite.rsvpYes}` : `🙏 ${t.invite.rsvpNo}`}
          </button>
        ))}
      </div>
      {status === "yes" && maxPeople > 1 && (
        <label className="block space-y-1.5 text-sm">
          <span>{t.invite.people} <span className="opacity-60">({fmt(t.invite.maxNote, { n: maxPeople })})</span></span>
          <Input name="attending" type="number" min={1} max={maxPeople} defaultValue={current.attending || maxPeople} className="bg-white/70" />
        </label>
      )}
      {status === "yes" && maxPeople === 1 && <input type="hidden" name="attending" value="1" />}
      <label className="block space-y-1.5 text-sm">
        <span>{t.invite.message} <span className="opacity-60">({t.common.optional})</span></span>
        <Textarea name="message" defaultValue={current.message} maxLength={1000} className="bg-white/70" />
      </label>
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" className="h-10 w-full" disabled={!status || pending}>
        {pending ? t.common.loading : t.invite.send}
      </Button>
    </form>
  );
}

export function CopyButton({ text, label }: { text: string; label?: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? `✓ ${t.common.copied}` : label ?? t.common.copy}
    </Button>
  );
}

export function GiftNoteForm({ token, done, preview }: { token: string; done: boolean; preview?: boolean }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(submitGiftNote.bind(null, token), undefined);
  if (state?.ok || done) return <p className="text-center">{t.invite.giftThanks}</p>;
  return (
    <details className="rounded-lg border bg-white/40 p-3">
      <summary className="cursor-pointer text-sm">{t.invite.giftNoteTitle}</summary>
      <form action={action} onSubmit={(e) => preview && e.preventDefault()} className="mt-3 space-y-2">
        <Input name="amount" type="number" min={0} placeholder={t.invite.giftAmount} className="bg-white/70" />
        <Textarea name="message" placeholder={t.invite.giftMessage} maxLength={1000} className="bg-white/70" />
        {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
        <Button type="submit" size="sm" disabled={pending}>{t.invite.giftSave}</Button>
      </form>
    </details>
  );
}
