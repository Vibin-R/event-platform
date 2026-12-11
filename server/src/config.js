import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, "../../.env"), quiet: true });

const env = process.env;
const isProduction = env.NODE_ENV === "production";

if (isProduction && (!env.JWT_SECRET || env.JWT_SECRET.length < 32)) {
  throw new Error("JWT_SECRET (32+ characters) is required in production");
}

export const config = {
  isProduction,
  isTest: env.NODE_ENV === "test",
  port: Number(env.PORT || 5000),
  mongoUri: env.MONGO_URI || "mongodb://127.0.0.1:27017/event_platform",
  jwtSecret: env.JWT_SECRET || "development-only-secret-change-me",
  /** Used to build links in emails. */
  appUrl: (env.APP_URL || "http://localhost:5173").replace(/\/$/, ""),
  timeZone: env.APP_TIMEZONE || "Asia/Kolkata",
  uploadDir: path.resolve(here, "..", env.UPLOAD_DIR || "uploads"),
  clientDist: path.resolve(here, "../../client/dist"),
  smtp: env.SMTP_HOST
    ? {
        host: env.SMTP_HOST,
        port: Number(env.SMTP_PORT || 587),
        secure: Number(env.SMTP_PORT) === 465,
        auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
      }
    : null,
  mailFrom: env.MAIL_FROM || "EventHub <no-reply@eventhub.test>",
  admin: {
    email: (env.ADMIN_EMAIL || "admin@eventhub.test").toLowerCase(),
    password: env.ADMIN_PASSWORD || "Admin@12345",
  },
};
