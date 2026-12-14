import type { L10n, PlanId, TemplateId } from "../config";

// All documents are plain JSON: ids are 24-char hex strings, dates are ISO strings.
export type Role = "couple" | "vendor" | "admin";
export type VendorStatus = "draft" | "pending" | "approved" | "rejected";
export type RsvpStatus = "pending" | "yes" | "no";

export interface UserDoc {
  _id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: Role;
  favorites: string[];
  isDemo?: boolean;
  createdAt: string;
}

export interface CategoryDoc {
  _id: string;
  slug: string;
  icon: string;
  name: L10n;
  order: number;
  createdAt: string;
}

export interface VendorDoc {
  _id: string;
  owner?: string;
  name: string;
  category: string;
  city: string;
  priceFrom?: number;
  capacity?: number;
  description: L10n;
  address?: string;
  mapUrl?: string;
  phone?: string;
  whatsapp?: string;
  viber?: string;
  photos: string[];
  status: VendorStatus;
  rejectReason?: string;
  ratingAvg: number;
  ratingCount: number;
  isDemo: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface ReviewDoc {
  _id: string;
  vendor: string;
  user: string;
  userName: string;
  rating: number;
  text: string;
  hidden: boolean;
  createdAt: string;
}

export interface ScheduleItem {
  time: string;
  title: string;
  place: string;
  mapUrl: string;
}
export interface BudgetItem {
  _id: string;
  title: string;
  planned: number;
  spent: number;
}
export interface ChecklistItem {
  _id: string;
  title: string;
  monthsBefore: number;
  done: boolean;
}

export interface WeddingDoc {
  _id: string;
  owner: string;
  partner1: string;
  partner2: string;
  date?: string;
  template: TemplateId;
  coverUrl?: string;
  welcomeText?: string;
  schedule: ScheduleItem[];
  rsvpDeadline?: string;
  kulabaEnabled: boolean;
  iban?: string;
  bankName?: string;
  accountHolder?: string;
  videoUrl?: string;
  plan: PlanId;
  planRequest?: { plan: PlanId; requestedAt: string };
  budget: BudgetItem[];
  checklist: ChecklistItem[];
  createdAt: string;
}

export interface InvitationDoc {
  _id: string;
  wedding: string;
  token: string;
  guestName: string;
  maxPeople: number;
  status: RsvpStatus;
  attending: number;
  message?: string;
  respondedAt?: string;
  giftAmount?: number;
  giftMessage?: string;
  giftAt?: string;
  createdAt: string;
}

export interface Collections {
  users: UserDoc;
  categories: CategoryDoc;
  vendors: VendorDoc;
  reviews: ReviewDoc;
  weddings: WeddingDoc;
  invitations: InvitationDoc;
}
export type CollectionName = keyof Collections;

/** Equality, or one of: $in, $ne, $gte, $lte, $regex (always case-insensitive). Array fields match if they contain the value. */
export type Cond = unknown | { $in?: unknown[]; $ne?: unknown; $gte?: number; $lte?: number; $regex?: string };
export type Filter<T> = { [K in keyof T]?: Cond };
export type Sort<T> = { [K in keyof T]?: 1 | -1 };
export type NewDoc<T> = Omit<T, "_id" | "createdAt"> & { _id?: string; createdAt?: string };

export interface Repo<T extends { _id: string }> {
  find(filter?: Filter<T>, opts?: { sort?: Sort<T>; limit?: number }): Promise<T[]>;
  findOne(filter: Filter<T>): Promise<T | null>;
  findById(id: string): Promise<T | null>;
  count(filter?: Filter<T>): Promise<number>;
  insert(doc: NewDoc<T>): Promise<T>;
  /** Sets the given fields on every match; fields set to undefined are removed. Returns the number of matches. */
  update(filter: Filter<T>, set: Partial<T>): Promise<number>;
  remove(filter: Filter<T>): Promise<number>;
}

export type DB = { [K in CollectionName]: Repo<Collections[K]> };
