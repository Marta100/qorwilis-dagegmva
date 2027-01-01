"use client";
import { Mail, Monitor, RotateCcw, Smartphone } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { FormField } from "@/components/form-field";
import { InviteCard, type InviteCardEvent } from "@/components/invite-card";
import { InviteEnvelope, ReplayEnvelope } from "@/components/invite-envelope";
import { Ornament } from "@/components/ornament";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldTitle } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { TEMPLATES_BY_TYPE, type EventType, type TemplateId } from "@/lib/config";
import { useI18n } from "@/lib/i18n/client";
import { COLOR_KEYS, isArt, TEMPLATE_COLORS, themeStyle, type InviteColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** The designs offered for this event type, and the host's own colours over the chosen one. */
export function TemplatePicker({ type, saved, template, colors, onChange }: {
  type: EventType;
  /** The event's saved design: stays on offer even if its type no longer lists it. */
  saved: TemplateId;
  template: TemplateId;
  colors: InviteColors;
  onChange: (template: TemplateId, colors: InviteColors) => void;
}) {
  const { t } = useI18n();
  const e = t.event;
  const offered = TEMPLATES_BY_TYPE[type];
  const templates = offered.includes(saved) ? offered : [...offered, saved];
  return (
    <>
      <Field>
        <FieldTitle>{e.template}</FieldTitle>
        <div role="group" aria-label={e.template} className="grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-3">
          {templates.map((x) => (
            // Another design starts with its own colours.
            <Button key={x} type="button" variant="ghost" onClick={() => x !== template && onChange(x, {})} aria-pressed={template === x}
              className={cn("flex-col items-stretch gap-0 overflow-hidden rounded-2xl border-2 p-0", template === x ? "border-primary" : "border-transparent hover:border-gold")}>
              <div className={`tpl-${x} p-3`} style={themeStyle(x)}>
                <div className="tpl-frame tpl-mini @container flex h-36 flex-col items-center justify-center rounded-md bg-card/70">
                  <span className={cn("tpl-heading text-3xl leading-none", type === "wedding" && "wedding-names text-4xl")}>Aa</span>
                  <Ornament template={x} className="mt-2" />
                </div>
              </div>
              <p className={cn("px-2 py-3 text-sm whitespace-normal wrap-anywhere", template === x && "font-semibold text-primary")}>{e.templates[x]}</p>
            </Button>
          ))}
        </div>
      </Field>
      <Field>
        <FieldTitle>{e.colors}</FieldTitle>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
          {/* A picture design has no card colour to change. */}
          {COLOR_KEYS.filter((k) => k !== "surface" || !isArt(template)).map((k) => (
            <FormField key={k} label={e.colorNames[k]}>
              <Input type="color" value={colors[k] ?? TEMPLATE_COLORS[template][k]} onChange={(ev) => onChange(template, { ...colors, [k]: ev.target.value })} className="cursor-pointer p-1.5" />
            </FormField>
          ))}
          <Button type="button" variant="outline" disabled={!Object.keys(colors).length} onClick={() => onChange(template, {})}>
            <RotateCcw aria-hidden /> {e.colorsReset}
          </Button>
        </div>
        <FieldDescription>{e.colorsHint}</FieldDescription>
      </Field>
    </>
  );
}

/** Screens the preview imitates: width, and the root font size globals.css gives that width. */
const SCREENS = { desktop: { width: 1024, root: 14 }, phone: { width: 390, root: 16 } };

/** The invitation as it will look, updated while the host types, on a computer or a 390px phone. */
export function LivePreview({ event, colors, envelope }: { event: InviteCardEvent; colors: InviteColors; envelope: boolean }) {
  const { t, locale } = useI18n();
  const [screen, setScreen] = useState<keyof typeof SCREENS>("desktop");
  // Off while editing; the envelope plays only when the host turns this on or presses replay, never while typing.
  const [guestView, setAsGuest] = useState(false);
  const asGuest = guestView && envelope;
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ room: 0, root: 16 });
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setSize({ room: el.clientWidth, root: parseFloat(getComputedStyle(document.documentElement).fontSize) });
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const { width, root } = SCREENS[screen];
  // Text is sized in rem, so matching the other screen's root size is a zoom; a screen wider than the room shrinks to fit.
  const text = root / size.root;
  const fit = Math.min(1, size.room / width);
  const card = (
    // inert: the buttons in it are a picture, not controls of the editor.
    <div inert className="mx-auto max-w-2xl space-y-6">
      <InviteCard e={event} t={t} locale={locale} />
    </div>
  );
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="font-medium">{t.event.livePreview}</p>
        <div className="flex flex-wrap gap-2">
        {envelope && <Toggle variant="outline" size="sm" pressed={asGuest} onPressedChange={setAsGuest}><Mail aria-hidden /> {t.event.previewGuest}</Toggle>}
        <ToggleGroup variant="outline" size="sm" value={[screen]} onValueChange={([v]) => v && setScreen(v as keyof typeof SCREENS)} aria-label={t.event.livePreview} className="flex-wrap">
          <ToggleGroupItem value="desktop"><Monitor aria-hidden /> {t.event.previewDesktop}</ToggleGroupItem>
          <ToggleGroupItem value="phone"><Smartphone aria-hidden /> {t.event.previewPhone}</ToggleGroupItem>
        </ToggleGroup>
        </div>
      </div>
      <div ref={box} data-testid="live-preview">
        {size.room > 0 && (
          <div className="mx-auto overflow-hidden rounded-2xl border" style={{ width: width / text, zoom: text * fit }}>
            {/* As a guest: a fixed height, like a screen, that scrolls once the envelope is open. */}
            <div className={cn(asGuest ? "h-[42rem]" : "@container/invite px-3 py-6", `tpl-${event.template}`)} style={themeStyle(event.template, colors)}>
              {asGuest ? (
                <InviteEnvelope framed type={event.type} template={event.template} colors={colors}>
                  <div className="@container/invite space-y-4 px-3 py-6">
                    <ReplayEnvelope />
                    {card}
                  </div>
                </InviteEnvelope>
              ) : card}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
