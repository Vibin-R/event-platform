import mongoose from "mongoose";

const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true },
    // Never returned by queries unless explicitly asked for.
    passwordHash: { type: String, required: true, select: false },
    logoUrl: { type: String, default: "" },
    description: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

organizationSchema.methods.toProfile = function () {
  const { _id, name, email, phone, logoUrl, description, isActive, createdAt } = this;
  return { _id, name, email, phone, logoUrl, description, isActive, createdAt };
};

export const Organization = mongoose.model("Organization", organizationSchema);
