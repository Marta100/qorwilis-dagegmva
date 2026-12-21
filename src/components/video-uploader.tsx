"use client";
import { useRef, useState } from "react";
import { Film } from "lucide-react";
import { MAX_VIDEO_MB, MAX_VIDEO_SECONDS, VIDEO_TYPES } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";

/** Seconds of a local video file, or null when the browser can't read it (some .mov codecs): then the size limit alone applies. */
function duration(file: File) {
  return new Promise<number | null>((resolve) => {
    const v = document.createElement("video");
    const url = URL.createObjectURL(file);
    const done = (d: number | null) => { URL.revokeObjectURL(url); resolve(d); };
    v.preload = "metadata";
    v.onloadedmetadata = () => done(Number.isFinite(v.duration) ? v.duration : null);
    v.onerror = () => done(null);
    v.src = url;
  });
}

/** POST with upload progress (fetch has none). */
function send(url: string, body: FormData, onProgress: (p: number) => void) {
  return new Promise<Record<string, unknown> | null>((resolve) => {
    const x = new XMLHttpRequest();
    x.open("POST", url);
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    x.onload = () => {
      try { resolve(x.status < 300 ? JSON.parse(x.responseText) : null); } catch { resolve(null); }
    };
    x.onerror = () => resolve(null);
    x.send(body);
  });
}

export function VideoUploader({ onUploaded, label, disabled }: { onUploaded: (url: string) => void; label: string; disabled?: boolean }) {
  const { t } = useI18n();
  const e = t.event;
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function upload(file: File) {
    setError("");
    if (!(VIDEO_TYPES as readonly string[]).includes(file.type)) return setError(e.videoType);
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) return setError(e.videoTooBig);
    const secs = await duration(file);
    if (secs !== null && secs > MAX_VIDEO_SECONDS + 1) return setError(e.videoTooLong);
    setProgress(0);
    const ticket = (await fetch("/api/upload/video").then((r) => (r.ok ? r.json() : null)).catch(() => null)) as
      | { direct: { url: string; fields: Record<string, string> } | null }
      | null;
    const body = new FormData();
    body.append("file", file);
    let url: unknown = null;
    if (ticket?.direct) {
      for (const [k, v] of Object.entries(ticket.direct.fields)) body.append(k, v);
      url = (await send(ticket.direct.url, body, setProgress))?.secure_url;
    } else if (ticket) {
      url = (await send("/api/upload/video", body, setProgress))?.url;
    }
    setProgress(null);
    if (typeof url === "string") onUploaded(url);
    else setError(e.videoFailed);
  }

  return (
    <div>
      <input ref={input} type="file" accept={VIDEO_TYPES.join(",")} className="hidden"
        onChange={(ev) => { const f = ev.target.files?.[0]; ev.target.value = ""; if (f) void upload(f); }} />
      <Button type="button" variant="outline" disabled={disabled || progress !== null} onClick={() => input.current?.click()}>
        <Film aria-hidden className="size-4" /> {progress !== null ? fmt(e.videoUploading, { p: progress }) : label}
      </Button>
      {progress !== null && (
        <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}
      {error && <p role="alert" className="mt-1 text-sm text-destructive">{error}</p>}
    </div>
  );
}
