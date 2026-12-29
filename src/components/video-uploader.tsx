"use client";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field";
import { Progress } from "@/components/ui/progress";
import { useRef, useState } from "react";
import { Film } from "lucide-react";
import { MAX_VIDEO_MB, VIDEO_TYPES } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";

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
    setProgress(0);
    const res = await fetch("/api/upload/video").catch(() => null);
    if (res?.status === 429) {
      setProgress(null);
      return setError(t.upload.errors.tooMany);
    }
    const ticket = (res?.ok ? await res.json().catch(() => null) : null) as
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
      <Input ref={input} type="file" accept={VIDEO_TYPES.join(",")} className="hidden"
        onChange={(ev) => { const f = ev.target.files?.[0]; ev.target.value = ""; if (f) void upload(f); }} />
      <Button type="button" variant="outline" disabled={disabled || progress !== null} onClick={() => input.current?.click()}>
        <Film aria-hidden className="size-5" /> {progress !== null ? fmt(e.videoUploading, { p: progress }) : label}
      </Button>
      {progress !== null && (
        <Progress value={progress} aria-label={label} className="mt-3 max-w-md" />
      )}
      {error && <FieldError className="mt-2">{error}</FieldError>}
    </div>
  );
}
