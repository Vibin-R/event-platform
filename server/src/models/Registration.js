import mongoose from "mongoose";

const { Schema } = mongoose;

const answerSchema = new Schema(
  {
    fieldId: String,
    // Label and type are copied so old registrations stay readable
    // even if the organizer later edits or removes the field.
    label: String,
    type: String,
    value: Schema.Types.Mixed,
  },
  { _id: false },
);

const registrationSchema = new Schema(
  {
    registrationId: { type: String, required: true, unique: true },
    event: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true },
    ticketId: { type: Schema.Types.ObjectId, required: true },
    ticketName: { type: String, required: true },
    // Copied out of `answers` so they can be searched and indexed.
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    phone: { type: String, default: "" },
    answers: [answerSchema],
  },
  { timestamps: true },
);

// One registration per email per event, enforced by the database.
registrationSchema.index({ event: 1, email: 1 }, { unique: true });
registrationSchema.index({ event: 1, createdAt: -1 });
registrationSchema.index({ organization: 1, createdAt: -1 });

export const Registration = mongoose.model("Registration", registrationSchema);
