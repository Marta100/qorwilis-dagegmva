"use client";
import { Clock, Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field";
import { useRef, useState } from "react";
import { MAX_IMAGE_BYTES, PHOTO_DAYS } from "@/lib/config";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

/**
 * Shrinks a photo to at most `max` px on its long side and re-encodes it as JPEG, lowering quality until it fits.
 * The server makes the final, smaller WebP, so this copy stays high quality.
 * Returns null when the browser can't decode it (e.g. HEIC outside Safari): the original is then sent as is.
 */
async function shrink(file: File, max = 1920): Promise<File | null> {
  if (file.type === "image/gif") return file;
  const src = URL.createObjectURL(file);
  try {
    // An <img> applies the EXIF rotation in every current browser (createImageBitmap's option is ignored by some
    // Safari versions); naturalWidth/Height and drawImage are then already upright. The re-encoded JPEG has no EXIF.
    const img = new Image();
    img.src = src;
    await img.decode();
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; // JPEG has no transparency: keep transparent PNG areas white, not black
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const q of [0.92, 0.85, 0.75, 0.6]) {
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", q));
      if (blob && (blob.size <= MAX_IMAGE_BYTES || q === 0.6)) return new File([blob], "photo.jpg", { type: "image/jpeg" });
    }
    return null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(src);
  }
}

/** Shown beside every upload of an event photo. */
export function PhotoExpiryNotice({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <Alert variant="warning" role="note" className={className}>
      <Clock aria-hidden />
      <AlertDescription>{fmt(t.upload.expiry, { n: PHOTO_DAYS })}</AlertDescription>
    </Alert>
  );
}

/**
 * Picks one or more photos, shrinks them and posts each to `endpoint`
 * (default /api/upload). Calls onUploaded with the stored URL.
 */
export function ImageUploader({
  onUploaded,
  endpoint = "/api/upload",
  extra,
  multiple = false,
  max,
  label,
  className,
}: {
  onUploaded: (url: string) => void;
  endpoint?: string;
  extra?: Record<string, string>;
  multiple?: boolean;
  /** Longest side in px after shrinking. */
  max?: number;
  label?: string;
  className?: string;
}) {
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState("");

  async function upload(files: File[]) {
    setError("");
    setProgress({ done: 0, total: files.length });
    for (const [i, file] of files.entries()) {
      const small = await shrink(file, max);
      const sent = small ?? file;
      const body = new FormData();
      body.append("file", sent);
      for (const [k, v] of Object.entries(extra ?? {})) body.append(k, v);
      const res = await fetch(endpoint, { method: "POST", body }).catch((e: Error) => e);
      const data = res instanceof Response ? ((await res.json().catch(() => ({}))) as { url?: string; error?: string }) : {};
      if (res instanceof Response && res.ok && data.url) onUploaded(data.url);
      else {
        // 413 comes from the host (body too large) without our JSON.
        const code = (res instanceof Response && res.status === 413 ? "size" : data.error) as keyof typeof t.upload.errors | undefined;
        const message = !(res instanceof Response) ? t.upload.network : code && code in t.upload.errors ? t.upload.errors[code] : t.common.error;
        const detail = res instanceof Response ? `${res.status}${data.error ? ` ${data.error}` : ""}` : res.message;
        console.error("[upload] failed", { endpoint, status: res instanceof Response ? res.status : null, error: data.error ?? (res instanceof Error ? res.message : null), name: file.name, type: file.type, originalBytes: file.size, sentBytes: sent.size, compressed: !!small });
        setError(`${message} (${detail})`);
        break;
      }
      setProgress({ done: i + 1, total: files.length });
    }
    setProgress(null);
  }

  return (
    <div className={className}>
      <Input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []).slice(0, 10);
          if (files.length) void upload(files);
          e.target.value = "";
        }}
      />
      <Button type="button" variant="outline" disabled={progress !== null} onClick={() => input.current?.click()}>
        {progress ? fmt(t.upload.uploading, { done: progress.done, total: progress.total }) : <><Upload aria-hidden /> {label ?? t.upload.upload}</>}
      </Button>
      {error && <FieldError className="mt-2">{error}</FieldError>}
    </div>
  );
}
