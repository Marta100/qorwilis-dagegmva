"use client";
import { useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

/** Shrinks a photo to at most `max` px on its long side and re-encodes it as JPEG. */
async function shrink(file: File, max = 1600): Promise<Blob> {
  if (file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise((res) => canvas.toBlob((b) => res(b ?? file), "image/jpeg", 0.85));
  } catch {
    return file; // e.g. HEIC the browser can't decode: send as is and let the server decide.
  }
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
  label,
  className,
}: {
  onUploaded: (url: string) => void;
  endpoint?: string;
  extra?: Record<string, string>;
  multiple?: boolean;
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
      const body = new FormData();
      body.append("file", new File([await shrink(file)], "photo.jpg", { type: file.type === "image/gif" ? "image/gif" : "image/jpeg" }));
      for (const [k, v] of Object.entries(extra ?? {})) body.append(k, v);
      const res = await fetch(endpoint, { method: "POST", body }).catch(() => null);
      const data = (await res?.json().catch(() => ({}))) as { url?: string; error?: string } | undefined;
      if (res?.ok && data?.url) onUploaded(data.url);
      else {
        const code = data?.error as keyof typeof t.upload.errors | undefined;
        setError(code && code in t.upload.errors ? t.upload.errors[code] : t.common.error);
        break;
      }
      setProgress({ done: i + 1, total: files.length });
    }
    setProgress(null);
  }

  return (
    <div className={className}>
      <input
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
        {progress ? fmt(t.upload.uploading, { done: progress.done, total: progress.total }) : `⬆ ${label ?? t.upload.upload}`}
      </Button>
      {error && <p className="mt-1 text-sm text-destructive">{error}</p>}
    </div>
  );
}
