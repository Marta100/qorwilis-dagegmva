"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { assertRole } from "@/lib/auth";
import { AdminFieldError, isAdminCollection, type AdminCollection } from "@/lib/admin-schema";
import { hasCollection, removeRecord, saveRecord } from "@/lib/adminService";
import { unusedImages } from "@/lib/dataService";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { deleteImages } from "@/lib/upload";
import type { FormState } from "./auth";

/** The signed-in admin, or throws. Also refuses a collection name that isn't ours. */
async function admin(name: string) {
  const s = await assertRole("admin");
  if (!isAdminCollection(name) || !hasCollection(name)) throw new Error("Not found");
  return s;
}

function finish(photos: (string | undefined)[]) {
  if (photos.length) after(async () => deleteImages(await unusedImages(photos)));
  revalidatePath("/", "layout"); // any page may show the record
}

export async function saveRecordAction(name: AdminCollection, id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  const s = await admin(name);
  const { t, locale } = await getI18n();
  let saved: Awaited<ReturnType<typeof saveRecord>>;
  try {
    saved = await saveRecord(name, id, fd, { userId: s.userId, locale });
  } catch (e) {
    if (!(e instanceof AdminFieldError)) throw e;
    const a = t.admin;
    return { error: ((name !== "events" || e.key === "_version") && a.wrongField[e.key as keyof typeof a.wrongField]) || fmt(a.wrong, { field: a.fields[e.key as keyof typeof a.fields] ?? e.key }) };
  }
  finish(saved.replaced);
  redirect(`/admin/${name}/${saved.id}`);
}

export async function deleteRecordAction(name: AdminCollection, id: string): Promise<{ ok: boolean; error?: string }> {
  const s = await admin(name);
  const { t } = await getI18n();
  const r = await removeRecord(name, id, s.userId);
  if ("error" in r) return { ok: false, error: t.admin.deleteError[r.error] };
  finish(r.photos);
  return { ok: true };
}
