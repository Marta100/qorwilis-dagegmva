import { after, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { getUser, setUserPhoto, unusedImages } from "@/lib/dataService";
import { rateLimited, UPLOAD_BLOCK_MS } from "@/lib/rate-limit";
import { deleteImages, readPhoto, saveImage, UploadError } from "@/lib/upload";

// A signed-in host or business sets their own profile photo; the one it replaces is deleted.
export async function POST(request: Request) {
  const s = await getSession();
  const user = s && s.role !== "admin" ? await getUser(s.userId) : null;
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (await rateLimited("upload", user._id))
    return NextResponse.json({ error: "tooMany" }, { status: 429, headers: { "retry-after": String(UPLOAD_BLOCK_MS / 1000) } });
  try {
    const { file } = await readPhoto(request);
    const url = await saveImage(file, "profiles");
    await setUserPhoto(user._id, url);
    if (user.photoUrl) after(async () => deleteImages(await unusedImages([user.photoUrl])));
    revalidatePath("/", "layout");
    return NextResponse.json({ url });
  } catch (e) {
    if (e instanceof UploadError) return NextResponse.json({ error: e.code }, { status: e.code === "unavailable" ? 503 : 400 });
    throw e;
  }
}
