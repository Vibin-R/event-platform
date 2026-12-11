import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { config } from "./config.js";
import { Admin } from "./models/Admin.js";
import { Event } from "./models/Event.js";
import { Organization } from "./models/Organization.js";
import { Registration } from "./models/Registration.js";

export async function connectDatabase(uri = config.mongoUri) {
  mongoose.set("sanitizeFilter", false); // all inputs are validated with zod before queries
  await mongoose.connect(uri, { maxPoolSize: 20, serverSelectionTimeoutMS: 8000 });
  // Unique indexes enforce our rules, so make sure they exist before serving traffic.
  await Promise.all([Admin, Event, Organization, Registration].map((model) => model.init()));
}

/** Creates the platform admin from the environment, once. */
export async function ensureAdmin() {
  if (config.isProduction && !process.env.ADMIN_PASSWORD) return;
  if (await Admin.exists({ email: config.admin.email })) return;
  await Admin.create({ email: config.admin.email, passwordHash: await bcrypt.hash(config.admin.password, 12) });
}
