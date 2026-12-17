"use client";
import { X } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { deletePhotoAction } from "@/app/actions/events";
import { useI18n } from "@/lib/i18n/client";
import { succeeded, useToast, useUndoable } from "@/components/toast";
import { ImageUploader } from "@/components/uploader";
import { Input } from "@/components/ui/input";

/** Guests add photos to a PRO event's shared album. */
export function GuestAlbumUpload({ eventId }: { eventId: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const [name, setName] = useState("");
  return (
    <div className="mx-auto mt-5 max-w-sm space-y-3">
      <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.album.yourName} aria-label={t.album.yourName} maxLength={60} className="h-10 bg-card text-center" />
      <ImageUploader
        multiple
        endpoint={`/api/album/${eventId}`}
        extra={{ name }}
        label={t.album.upload}
        className="[&_button]:h-12 [&_button]:w-full [&_button]:rounded-full"
        onUploaded={() => {
          toast(t.album.thanks);
          router.refresh();
        }}
      />
    </div>
  );
}

/** Host's view of the album: upload and delete. */
export function HostAlbum({ eventId, photos }: { eventId: string; photos: { _id: string; url: string; uploaderName?: string }[] }) {
  const { t } = useI18n();
  const router = useRouter();
  const undoable = useUndoable();
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const shown = photos.filter((p) => !hidden.has(p._id));
  const remove = (id: string) => {
    setHidden((h) => new Set(h).add(id));
    undoable({
      text: t.common.removed,
      commit: () => succeeded(deletePhotoAction(eventId, id)),
      restore: () => setHidden((h) => {
        const next = new Set(h);
        next.delete(id);
        return next;
      }),
    });
  };
  return (
    <div className="space-y-4">
      <ImageUploader multiple endpoint={`/api/album/${eventId}`} extra={{ name: "" }} onUploaded={() => router.refresh()} />
      {shown.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">{t.album.empty}</p>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((p) => (
            <figure key={p._id} className="group relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt="" loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
              {p.uploaderName && (
                <figcaption className="absolute inset-x-0 bottom-0 rounded-b-xl bg-black/45 px-2 py-1 text-xs text-white">{p.uploaderName}</figcaption>
              )}
              <button
                type="button"
                aria-label={t.common.delete}
                onClick={() => remove(p._id)}
                className="absolute right-1.5 top-1.5 size-10 rounded-full bg-card/90 text-sm shadow transition md:size-8 md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
              >
                <X aria-hidden className="size-4" />
              </button>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
