"use client";
import { useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const MAX = { image: 10 * 1024 * 1024, video: 100 * 1024 * 1024 };

/** Uploads straight from the browser to Cloudinary. Falls back to pasting a URL when Cloudinary isn't configured. */
export function Uploader({ kind, onUploaded }: { kind: "image" | "video"; onUploaded: (url: string) => void }) {
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [fallback, setFallback] = useState(false);
  const [url, setUrl] = useState("");

  async function upload(file: File) {
    setError("");
    if (file.size > MAX[kind]) return setError(t.upload.tooBig);
    const res = await fetch("/api/upload/sign", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind }),
    });
    if (res.status === 501) return setFallback(true);
    if (!res.ok) return setError(t.common.error);
    const sig = (await res.json()) as { url: string; apiKey: string; timestamp: number; folder: string; signature: string };

    const form = new FormData();
    form.append("file", file);
    form.append("api_key", sig.apiKey);
    form.append("timestamp", String(sig.timestamp));
    form.append("folder", sig.folder);
    form.append("signature", sig.signature);

    // XHR instead of fetch to get upload progress for large videos.
    await new Promise<void>((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", sig.url);
      xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
      xhr.onload = () => {
        setProgress(null);
        try {
          const data = JSON.parse(xhr.responseText) as { secure_url?: string };
          if (xhr.status < 300 && data.secure_url) onUploaded(data.secure_url);
          else setError(t.common.error);
        } catch {
          setError(t.common.error);
        }
        resolve();
      };
      xhr.onerror = () => {
        setProgress(null);
        setError(t.common.error);
        resolve();
      };
      setProgress(0);
      xhr.send(form);
    });
  }

  if (fallback) {
    return (
      <div className="space-y-1.5">
        <p className="text-xs text-muted-foreground">{t.upload.notConfigured}</p>
        <div className="flex gap-2">
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder={t.upload.pasteUrl} />
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (/^https:\/\//.test(url)) {
                onUploaded(url);
                setUrl("");
              }
            }}
          >
            {t.upload.useUrl}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <input
        ref={input}
        type="file"
        accept={kind === "video" ? "video/*" : "image/*"}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void upload(f);
          e.target.value = "";
        }}
      />
      <Button type="button" variant="outline" disabled={progress !== null} onClick={() => input.current?.click()}>
        {progress !== null ? fmt(t.upload.uploading, { p: progress }) : `⬆ ${t.upload.upload}`}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
