"use client";
import { Images, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { deletePhotoAction } from "@/app/actions/events";
import { useI18n } from "@/lib/i18n/client";
import { succeeded, useToast, useUndoable } from "@/components/toast";
import { ImageUploader, PhotoExpiryNotice } from "@/components/uploader";
import { Input } from "@/components/ui/input";

/** Guests add photos to a PRO event's shared album. */
export function GuestAlbumUpload({ eventId }: { eventId: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const [name, setName] = useState("");
  return (
    <div className="mx-auto mt-5 max-w-md space-y-4">
      <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.album.yourName} aria-label={t.album.yourName} maxLength={60} className="bg-card text-center" />
      <ImageUploader
        multiple
        endpoint={`/api/album/${eventId}`}
        extra={{ name }}
        label={t.album.upload}
        className="[&_button]:w-full"
        onUploaded={() => {
          toast(t.album.thanks);
          router.refresh();
        }}
      />
      <PhotoExpiryNotice />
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
    <div className="space-y-6">
      <ImageUploader multiple endpoint={`/api/album/${eventId}`} extra={{ name: "" }} onUploaded={() => router.refresh()} />
      <PhotoExpiryNotice />
      {shown.length === 0 ? (
        <Empty><EmptyHeader><EmptyMedia variant="icon"><Images aria-hidden /></EmptyMedia><EmptyDescription>{t.album.empty}</EmptyDescription></EmptyHeader></Empty>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {shown.map((p) => (
            <figure key={p._id} className="group relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt="" loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
              {p.uploaderName && (
                <figcaption className="absolute inset-x-0 bottom-0 rounded-b-xl bg-black/45 px-3 py-2 text-sm text-white">{p.uploaderName}</figcaption>
              )}
              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                aria-label={t.common.delete}
                onClick={() => remove(p._id)}
                className="absolute right-2 top-2 bg-card/90 shadow"
              >
                <X aria-hidden className="size-5" />
              </Button>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
