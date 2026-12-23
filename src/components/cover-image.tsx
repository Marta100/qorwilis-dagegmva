"use client";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { RotateCw, Undo2 } from "lucide-react";
import { useEffect, useRef } from "react";
import type { CoverCrop } from "@/lib/data/types";
import { DEFAULT_COVER_CROP } from "@/lib/event-utils";
import { useI18n } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/*
 * Framing model, the same everywhere the cover is drawn:
 *  - x / y (0–100) are the focus point: object-position pans across what object-cover crops away,
 *    and the zoom is anchored there, so the frame is always fully covered (no bars) at any zoom.
 *  - rotate turns a wrapper whose sides are swapped (container units), so 90°/270° also fill the frame.
 */
export function CoverImage({ src, crop, className, imgClassName, imgRef }: {
  src: string;
  crop?: CoverCrop;
  className?: string;
  imgClassName?: string;
  imgRef?: React.Ref<HTMLImageElement>;
}) {
  const { x, y, scale, rotate } = crop ?? DEFAULT_COVER_CROP;
  const side = rotate % 180 !== 0;
  return (
    <div className={cn("relative overflow-hidden [container-type:size]", className)}>
      <div
        className="absolute left-1/2 top-1/2"
        style={{ width: side ? "100cqh" : "100%", height: side ? "100cqw" : "100%", transform: `translate(-50%, -50%) rotate(${rotate}deg)` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={src}
          alt=""
          draggable={false}
          className={cn("size-full select-none object-cover", imgClassName)}
          style={{ objectPosition: `${x}% ${y}%`, transformOrigin: `${x}% ${y}%`, transform: scale !== 1 ? `scale(${scale})` : undefined }}
        />
      </div>
    </div>
  );
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
// Rounded so the value saved and the value on screen compare equal after a save ("unsaved" marker).
const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;

/** Editor stage: drag to pan (mouse/touch), wheel or pinch to zoom, plus zoom slider, 90° rotate and reset. */
export function CoverFramer({ src, crop, onChange, className }: {
  src: string;
  crop: CoverCrop;
  onChange: React.Dispatch<React.SetStateAction<CoverCrop>>;
  className?: string;
}) {
  const { t } = useI18n();
  const stage = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; scale: number } | null>(null);
  const setScale = (s: number) => onChange((c) => ({ ...c, scale: r2(clamp(s, 1, 3)) }));

  // Native listener: React's wheel handler is passive and can't stop the page from scrolling.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const wheel = (ev: WheelEvent) => {
      ev.preventDefault();
      onChange((c) => ({ ...c, scale: r2(clamp(c.scale * Math.exp(-ev.deltaY * 0.002), 1, 3)) }));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [onChange]);

  // Moves the photo with the pointer: converts screen pixels into focus-point percent for the current zoom/rotation.
  function pan(dx: number, dy: number) {
    const el = img.current;
    if (!el?.naturalWidth) return;
    onChange((c) => {
      const a = (c.rotate * Math.PI) / 180;
      const lx = dx * Math.cos(a) + dy * Math.sin(a);
      const ly = -dx * Math.sin(a) + dy * Math.cos(a);
      const w = el.clientWidth, h = el.clientHeight;
      const fit = Math.max(w / el.naturalWidth, h / el.naturalHeight);
      const spanX = c.scale * (el.naturalWidth * fit - w) + (c.scale - 1) * w;
      const spanY = c.scale * (el.naturalHeight * fit - h) + (c.scale - 1) * h;
      return {
        ...c,
        x: spanX > 0.5 ? r1(clamp(c.x - (lx / spanX) * 100, 0, 100)) : c.x,
        y: spanY > 0.5 ? r1(clamp(c.y - (ly / spanY) * 100, 0, 100)) : c.y,
      };
    });
  }

  const dist = () => {
    const [p, q] = [...pointers.current.values()];
    return Math.hypot(p.x - q.x, p.y - q.y);
  };
  const end = (ev: React.PointerEvent) => {
    pointers.current.delete(ev.pointerId);
    pinch.current = null;
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div
        ref={stage}
        className="relative cursor-grab touch-none overflow-hidden rounded-xl border border-gold/40 active:cursor-grabbing"
        onPointerDown={(ev) => {
          ev.currentTarget.setPointerCapture(ev.pointerId);
          pointers.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
          if (pointers.current.size === 2) pinch.current = { dist: dist(), scale: crop.scale };
        }}
        onPointerMove={(ev) => {
          const prev = pointers.current.get(ev.pointerId);
          if (!prev) return;
          pointers.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
          if (pointers.current.size === 1) pan(ev.clientX - prev.x, ev.clientY - prev.y);
          else if (pinch.current && pinch.current.dist > 0) setScale((pinch.current.scale * dist()) / pinch.current.dist);
        }}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <CoverImage src={src} crop={crop} imgRef={img} className="aspect-[16/10] w-full" />
        <p className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-3 pb-2 pt-6 text-center text-sm text-white">
          {t.event.coverDrag}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-64 flex-1 items-center gap-4">
          <Label id="cover-zoom">{t.event.coverZoom}</Label>
          <Slider
            aria-labelledby="cover-zoom"
            min={1}
            max={3}
            step={0.01}
            value={[crop.scale]}
            onValueChange={(v) => setScale(Array.isArray(v) ? v[0] : v)}
            className="flex-1"
          />
        </div>
        <Button type="button" variant="outline" onClick={() => onChange((c) => ({ ...c, rotate: ((c.rotate + 90) % 360) as CoverCrop["rotate"] }))}>
          <RotateCw aria-hidden className="size-5" /> {t.event.coverRotate}
        </Button>
        <Button type="button" variant="outline" onClick={() => onChange(DEFAULT_COVER_CROP)}>
          <Undo2 aria-hidden className="size-5" /> {t.event.coverReset}
        </Button>
      </div>
    </div>
  );
}
