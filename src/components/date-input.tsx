"use client";
import { CalendarDays } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { formatEventDate, parseDay, showDay } from "@/lib/event-utils";
import { useI18n } from "@/lib/i18n/client";

/**
 * A date typed day first ("10.01.2027"), with the date in words below it. The browser's own date field follows
 * the browser's language (10 January can read 01/10), so it stays invisible: it opens the calendar and posts
 * "2027-01-10" under `name`. With `time`: "10.01.2027 18:00", posted as "2027-01-10T18:00".
 */
export function DateInput({ name, defaultValue = "", required, time = false, className, "aria-label": label }: {
  name: string;
  defaultValue?: string;
  required?: boolean;
  time?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  const { t, locale } = useI18n();
  const d = t.dateField;
  const [text, setText] = useState(() => showDay(defaultValue));
  const [left, setLeft] = useState(false);
  const typed = useRef<HTMLInputElement>(null);
  const native = useRef<HTMLInputElement>(null);
  const value = parseDay(text, time);
  const error = text.trim() && !value ? (time ? d.invalidTime : d.invalid) : "";
  // Stops the form from being sent with a date it can't read.
  useEffect(() => typed.current?.setCustomValidity(error), [error]);

  return (
    <span className="block space-y-1">
      <InputGroup className={className}>
        <InputGroupInput ref={typed} value={text} required={required} aria-label={label} aria-invalid={left && !!error} autoComplete="off"
          inputMode={time ? undefined : "numeric"} placeholder={time ? d.formatTime : d.format}
          onChange={(e) => { setText(e.target.value); setLeft(false); }}
          onBlur={() => { setLeft(true); if (value) setText(showDay(value)); }} />
        <Input ref={native} name={name} type={time ? "datetime-local" : "date"} value={value} onChange={(e) => setText(showDay(e.target.value))}
          tabIndex={-1} aria-hidden className="pointer-events-none absolute inset-0 -z-10 h-full opacity-0" />
        <InputGroupAddon align="inline-end">
          <InputGroupButton size="icon-sm" aria-label={label ? `${d.open}: ${label}` : d.open} onClick={() => native.current?.showPicker()}><CalendarDays aria-hidden /></InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {left && error ? <span role="alert" className="block text-sm text-destructive">{error}</span>
        : value && <span className="block text-sm capitalize text-muted-foreground">{formatEventDate(`${value.slice(0, 10)}T12:00:00+04:00`, locale).date}</span>}
    </span>
  );
}
