/**
 * One document per event. The landing page, form definition and ticket categories
 * are embedded: they are small, always loaded with the event, and keeping tickets
 * inside the event lets us reserve a seat with a single atomic update.
 * Registrations grow without limit, so they live in their own collection.
 */
import mongoose from "mongoose";
import { DEFAULT_THEME } from "../../../shared/constants.js";

const { Schema } = mongoose;

const sectionSchema = new Schema(
  {
    id: { type: String, required: true },
    type: { type: String, required: true },
    title: { type: String, default: "" },
    content: { type: String, default: "" },
    // Shape depends on the section type (speakers, FAQ entries...). Validated by zod.
    items: { type: [Schema.Types.Mixed], default: [] },
  },
  { _id: false },
);

const fieldSchema = new Schema(
  {
    id: { type: String, required: true },
    // "name", "email" and "phone" are used for search and email.
    key: { type: String, default: null },
    label: { type: String, required: true },
    type: { type: String, required: true },
    required: { type: Boolean, default: false },
    placeholder: { type: String, default: "" },
    options: { type: [String], default: [] },
    min: { type: Number, default: null },
    max: { type: Number, default: null },
  },
  { _id: false },
);

const ticketSchema = new Schema({
  name: { type: String, required: true },
  description: { type: String, default: "" },
  quantity: { type: Number, required: true, min: 1 },
  sold: { type: Number, default: 0, min: 0 },
});

const eventSchema = new Schema(
  {
    organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true },
    slug: { type: String, required: true, unique: true },

    name: { type: String, required: true },
    description: { type: String, default: "" },
    category: { type: String, required: true },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    mode: { type: String, enum: ["offline", "online"], required: true },
    venue: { type: String, default: "" },
    onlineLink: { type: String, default: "" },
    organizerName: { type: String, required: true },
    organizerDetails: { type: String, default: "" },
    contactEmail: { type: String, required: true },
    contactPhone: { type: String, default: "" },
    bannerUrl: { type: String, default: "" },
    logoUrl: { type: String, default: "" },
    videoUrl: { type: String, default: "" },

    page: {
      template: { type: String, default: "classic" },
      theme: {
        primaryColor: { type: String, default: DEFAULT_THEME.primaryColor },
        backgroundColor: { type: String, default: DEFAULT_THEME.backgroundColor },
        textColor: { type: String, default: DEFAULT_THEME.textColor },
        font: { type: String, default: DEFAULT_THEME.font },
        corners: { type: String, default: DEFAULT_THEME.corners },
      },
      headline: { type: String, default: "" },
      subheadline: { type: String, default: "" },
      highlights: { type: [String], default: [] },
      sections: { type: [sectionSchema], default: [] },
    },

    formFields: { type: [fieldSchema], default: [] },

    tickets: { type: [ticketSchema], default: [] },
    maxRegistrations: { type: Number, default: 100, min: 1 },
    registeredCount: { type: Number, default: 0, min: 0 },
    registrationStart: { type: Date, default: null },
    registrationEnd: { type: Date, default: null },

    status: { type: String, enum: ["draft", "published", "cancelled"], default: "draft" },
    registrationClosed: { type: Boolean, default: false },
    takenDown: { type: Boolean, default: false },
    takedownReason: { type: String, default: "" },
  },
  { timestamps: true, minimize: false },
);

eventSchema.index({ organization: 1, startsAt: -1 });

export const Event = mongoose.model("Event", eventSchema);
