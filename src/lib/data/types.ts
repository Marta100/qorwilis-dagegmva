import type { InviteColors } from "../theme";
import type { AgeGroup, BankId, EventType, GuestStatus, L10n, PlanId, TemplateId } from "../config";

// All documents are plain JSON: ids are 24-char hex strings, dates are ISO strings.
// These types are the contract between the app and storage (data.json today, MongoDB later).

export type Role = "host" | "vendor" | "admin";

/** How the user signs in. */
export type AuthProvider = "password" | "google";

export interface UserDoc {
  _id: string;
  email: string;
  name: string;
  role: Role;
  /** Only for the "password" provider. */
  passwordHash?: string;
  /** Only for the "google" provider: Google's permanent account id (`sub`). */
  googleId?: string;
  providers: AuthProvider[];
  /** Profile photo, uploaded by the user. */
  photoUrl?: string;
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

export type VendorStatus = "draft" | "pending" | "approved" | "rejected";

export interface VendorService {
  name: string;
  price: number;
  unit?: string;
}

export interface VendorDoc {
  _id: string;
  owner?: string;
  name: string;
  category: string;
  city: string;
  priceFrom?: number;
  priceTo?: number;
  capacity?: number;
  short: L10n;
  description: L10n;
  coverUrl?: string;
  photos: string[];
  services: VendorService[];
  address?: string;
  mapUrl?: string;
  phone?: string;
  whatsapp?: string;
  viber?: string;
  instagram?: string;
  /** Optional links (https URLs); a business may have none and only phone / WhatsApp / Viber. */
  website?: string;
  facebook?: string;
  status: VendorStatus;
  rejectReason?: string;
  featured: boolean;
  featuredRequested?: boolean;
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

export interface TimelineItem {
  time: string;
  title: string;
  place?: string;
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

export interface PackageSettings {
  /** perGuest: basePrice per seated guest; fixed: basePrice for the package + extra* above the included counts.
   *  Unset (older events): perGuest for weddings, fixed otherwise (see packageMode). */
  mode?: "perGuest" | "fixed" | "kidsCenter";
  /** kidsCenter (birthdays only): basePrice per child; parentsOrder is one amount for the parents' coffee, tea, extra dishes. */
  basePrice: number;
  parentsOrder?: number;
  includedAdults: number;
  includedKids: number;
  extraAdult: number;
  extraKid: number;
  /** Children 0–3 don't count toward the kids limit. */
  babiesFree: boolean;
}

export interface GiftFund {
  enabled: boolean;
  title?: string;
  bank: BankId;
  iban: string;
  holder: string;
  /** Corporate only: fee per employee when employees pay (enabled). Unset/disabled = company covers the full cost. */
  fee?: number;
}

/** Cover framing: focus point x/y in % (0–100), zoom 1–3, rotation in 90° steps. */
export type CoverCrop = { x: number; y: number; scale: number; rotate: 0 | 90 | 180 | 270 };

export interface EventDoc {
  _id: string;
  owner: string;
  type: EventType;
  title: string;
  hosts: string;
  date: string;
  locationName: string;
  address?: string;
  mapUrl?: string;
  message?: string;
  timeline: TimelineItem[];
  template: TemplateId;
  /** The host's own colours over the design's. Unset = the design as is. */
  colors?: InviteColors;
  /** false = guests see the invitation at once. Unset = sealed in an envelope first. */
  envelope?: false;
  coverUrl?: string;
  /** How the host framed the cover (see CoverImage). Unset = centered, upper-third focus. */
  coverCrop?: CoverCrop;
  videoUrl?: string;
  rsvpDeadline?: string;
  gift: GiftFund;
  package: PackageSettings;
  /** Weddings only: no children invited. */
  adultsOnly?: boolean;
  /** How many people the host invited; the "no reply yet" card shows the rest. Unset = only listed pending guests. */
  expectedGuests?: number;
  plan: PlanId;
  planRequest?: { plan: PlanId; requestedAt: string };
  selectedVendors: string[];
  budget: BudgetItem[];
  checklist: ChecklistItem[];
  /** Secret token for the read-only manager summary link. */
  summaryToken: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface RsvpMember {
  name: string;
  ageGroup: AgeGroup;
}

export interface RsvpDoc {
  _id: string;
  event: string;
  /** Random id kept in the guest's localStorage: one answer per device. Empty for host-added guests. */
  deviceId?: string;
  name: string;
  ageGroup: AgeGroup;
  status: GuestStatus;
  members: RsvpMember[];
  note?: string;
  /** Family / group tag set by the host; defaults to the guest's name. */
  group?: string;
  source: "guest" | "host";
  createdAt: string;
  updatedAt?: string;
}

export interface PhotoDoc {
  _id: string;
  event: string;
  url: string;
  uploaderName?: string;
  createdAt: string;
}

export interface Collections {
  users: UserDoc;
  categories: CategoryDoc;
  vendors: VendorDoc;
  reviews: ReviewDoc;
  events: EventDoc;
  rsvps: RsvpDoc;
  photos: PhotoDoc;
}
export type CollectionName = keyof Collections;

/** Equality, or one of: $in, $ne, $gte, $lte, $regex (always case-insensitive). "a.b" reads a field inside an object. Array fields match if they contain the value. */
export type Cond = unknown;
export type Filter<T> = { [K in keyof T]?: Cond };
export type Sort<T> = { [K in keyof T]?: 1 | -1 };
export type NewDoc<T> = Omit<T, "_id" | "createdAt"> & { _id?: string; createdAt?: string };

/** One collection. A MongoDB implementation of this interface can replace the JSON store later. */
export interface Repo<T extends { _id: string }> {
  find(filter?: Filter<T>, opts?: { sort?: Sort<T>; limit?: number; skip?: number; /** Load only this field (MongoDB; the JSON store has everything in memory). */ only?: keyof T & string }): Promise<T[]>;
  findOne(filter: Filter<T>): Promise<T | null>;
  findById(id: string): Promise<T | null>;
  count(filter?: Filter<T>): Promise<number>;
  insert(doc: NewDoc<T>): Promise<T>;
  /** Sets the given fields on every match; fields set to undefined are removed. Returns the number of matches. */
  update(filter: Filter<T>, set: Partial<T>): Promise<number>;
  remove(filter: Filter<T>): Promise<number>;
}

export type Store = { [K in CollectionName]: Repo<Collections[K]> };
