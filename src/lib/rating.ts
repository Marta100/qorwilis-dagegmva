import "server-only";
import { getDb } from "./data";

export async function recomputeRating(vendorId: string) {
  const db = await getDb();
  const reviews = await db.reviews.find({ vendor: vendorId, hidden: false });
  const count = reviews.length;
  const avg = count ? reviews.reduce((n, r) => n + r.rating, 0) / count : 0;
  await db.vendors.update({ _id: vendorId }, { ratingAvg: avg, ratingCount: count });
}
