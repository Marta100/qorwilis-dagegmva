// Mongoose schemas, used only by the MongoDB driver (src/lib/data/mongo-driver.ts).
// The app itself works with the plain document types in src/lib/data/types.ts.
import mongoose, { Schema } from "mongoose";

const { models, model } = mongoose;
const ref = (name: string) => ({ type: Schema.Types.ObjectId, ref: name });
const l10n = { ka: { type: String, default: "" }, en: { type: String, default: "" }, ru: { type: String, default: "" } };

const UserSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, enum: ["couple", "vendor", "admin"], required: true },
    favorites: [ref("Vendor")],
    isDemo: Boolean,
  },
  { timestamps: true },
);

const CategorySchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    icon: { type: String, default: "✨" },
    name: l10n,
    order: { type: Number, default: 100 },
  },
  { timestamps: true },
);

const VendorSchema = new Schema(
  {
    owner: { ...ref("User"), index: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, index: true },
    city: { type: String, required: true, index: true },
    priceFrom: Number,
    capacity: Number,
    description: l10n,
    address: String,
    mapUrl: String,
    phone: String,
    whatsapp: String,
    viber: String,
    photos: { type: [String], default: [] },
    status: { type: String, enum: ["draft", "pending", "approved", "rejected"], default: "draft", index: true },
    rejectReason: String,
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const ReviewSchema = new Schema(
  {
    vendor: { ...ref("Vendor"), required: true, index: true },
    user: { ...ref("User"), required: true },
    userName: { type: String, required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    text: { type: String, default: "", maxlength: 2000 },
    hidden: { type: Boolean, default: false },
  },
  { timestamps: true },
);
ReviewSchema.index({ vendor: 1, user: 1 }, { unique: true });

const WeddingSchema = new Schema(
  {
    owner: { ...ref("User"), required: true, unique: true },
    partner1: { type: String, default: "" },
    partner2: { type: String, default: "" },
    date: Date,
    template: { type: String, enum: ["classic", "georgian", "floral"], default: "classic" },
    coverUrl: String,
    welcomeText: String,
    schedule: [{ _id: false, time: String, title: String, place: String, mapUrl: String }],
    rsvpDeadline: Date,
    kulabaEnabled: { type: Boolean, default: true },
    iban: String,
    bankName: String,
    accountHolder: String,
    videoUrl: String,
    plan: { type: String, enum: ["free", "p100", "p250", "unlimited"], default: "free" },
    planRequest: { _id: false, plan: String, requestedAt: Date },
    budget: [{ title: String, planned: { type: Number, default: 0 }, spent: { type: Number, default: 0 } }],
    checklist: [{ title: String, monthsBefore: { type: Number, default: 0 }, done: { type: Boolean, default: false } }],
  },
  { timestamps: true },
);

const InvitationSchema = new Schema(
  {
    wedding: { ...ref("Wedding"), required: true, index: true },
    token: { type: String, required: true, unique: true },
    guestName: { type: String, required: true, trim: true },
    maxPeople: { type: Number, default: 1, min: 1, max: 20 },
    status: { type: String, enum: ["pending", "yes", "no"], default: "pending" },
    attending: { type: Number, default: 0 },
    message: { type: String, maxlength: 1000 },
    respondedAt: Date,
    giftAmount: Number,
    giftMessage: { type: String, maxlength: 1000 },
    giftAt: Date,
  },
  { timestamps: true },
);

const get = (name: string, schema: Schema) => models[name] || model(name, schema);

export const MODELS = {
  users: get("User", UserSchema),
  categories: get("Category", CategorySchema),
  vendors: get("Vendor", VendorSchema),
  reviews: get("Review", ReviewSchema),
  weddings: get("Wedding", WeddingSchema),
  invitations: get("Invitation", InvitationSchema),
};
