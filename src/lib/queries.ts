import "server-only";
import { escapeRegex, getDb, type CategoryDoc, type Filter, type VendorDoc } from "./data";

export type CategoryDTO = CategoryDoc;
export type VendorDTO = VendorDoc;

export async function getCategories(): Promise<CategoryDTO[]> {
  const db = await getDb();
  return db.categories.find({}, { sort: { order: 1, slug: 1 } });
}

export type VendorFilters = {
  category?: string;
  city?: string;
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  guests?: number;
};

export async function searchVendors(f: VendorFilters): Promise<VendorDTO[]> {
  const db = await getDb();
  const filter: Filter<VendorDoc> = { status: "approved", category: f.category, city: f.city };
  if (f.q) filter.name = { $regex: escapeRegex(f.q.slice(0, 80)) };
  if (f.minPrice != null || f.maxPrice != null) {
    filter.priceFrom = {
      ...(f.minPrice != null ? { $gte: f.minPrice } : {}),
      ...(f.maxPrice != null ? { $lte: f.maxPrice } : {}),
    };
  }
  if (f.guests != null) filter.capacity = { $gte: f.guests };
  return db.vendors.find(filter, { sort: { isDemo: 1, ratingAvg: -1, createdAt: -1 }, limit: 60 });
}

export function num(v: unknown): number | undefined {
  if (typeof v !== "string" || v.trim() === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}
