import cookieParser from "cookie-parser";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import mongoose from "mongoose";
import multer from "multer";
import fs from "node:fs";
import path from "node:path";
import { config } from "./config.js";
import { requireOrganization } from "./middleware/auth.js";
import { saveImage, singleImage } from "./middleware/upload.js";
import { adminRouter } from "./routes/admin.js";
import { authRouter } from "./routes/auth.js";
import { dashboardRouter } from "./routes/dashboard.js";
import { eventRouter } from "./routes/events.js";
import { publicRouter } from "./routes/public.js";
import { AppError } from "./utils/errors.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.set("timeZone", config.timeZone);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          // Event pages may show images hosted elsewhere.
          "img-src": ["'self'", "data:", "blob:", "https:", "http:"],
          "upgrade-insecure-requests": config.isProduction ? [] : null,
        },
      },
    }),
  );
  app.use(express.json({ limit: "200kb" }));
  app.use(cookieParser());
  app.use("/uploads", express.static(config.uploadDir, { maxAge: "7d", immutable: true }));

  app.get("/api/health", (req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json({ ok: connected });
  });

  // Slows down password guessing.
  const loginLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    skipSuccessfulRequests: true,
    skip: () => config.isTest,
    message: { error: "Too many attempts. Please try again later." },
    standardHeaders: "draft-8",
    legacyHeaders: false,
  });
  app.use(["/api/auth/login", "/api/auth/signup", "/api/admin/login"], loginLimit);

  app.use("/api/auth", authRouter);
  app.use("/api/public", publicRouter);
  app.use("/api/admin", adminRouter);
  app.use("/api/dashboard", requireOrganization, dashboardRouter);
  app.use("/api/events", requireOrganization, eventRouter);
  app.post("/api/uploads", requireOrganization, singleImage("image"), async (req, res) => {
    if (!req.file) throw new AppError(400, "Choose an image to upload");
    res.status(201).json({ url: await saveImage(req.file) });
  });
  app.use("/api", () => {
    throw new AppError(404, "Not found");
  });

  // In production this server also serves the built React app.
  if (fs.existsSync(config.clientDist)) {
    app.use(express.static(config.clientDist));
    app.get("/{*path}", (req, res) => res.sendFile(path.join(config.clientDist, "index.html")));
  }

  // Express 5 sends errors thrown in async handlers here.
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof AppError) {
      return res.status(error.status).json({ error: error.message, fields: error.fields });
    }
    if (error instanceof multer.MulterError) {
      const message = error.code === "LIMIT_FILE_SIZE" ? "Image must be 5 MB or smaller" : "Invalid upload";
      return res.status(400).json({ error: message });
    }
    if (error.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON" });
    if (error.type === "entity.too.large") return res.status(413).json({ error: "Request is too large" });

    console.error(error);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  });

  return app;
}
