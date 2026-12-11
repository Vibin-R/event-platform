import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import multer from "multer";
import { config } from "../config.js";
import { AppError } from "../utils/errors.js";

const MAX_BYTES = 5 * 1024 * 1024;

const receive = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
});

export const singleImage = (fieldName) => receive.single(fieldName);

/**
 * The file's first bytes decide its type; the name and Content-Type sent by the
 * client are ignored. SVG is not accepted because it can contain scripts.
 */
function extensionFor(buffer) {
  const hex = buffer.subarray(0, 12).toString("hex");
  if (hex.startsWith("89504e470d0a1a0a")) return "png";
  if (hex.startsWith("ffd8ff")) return "jpg";
  if (hex.startsWith("47494638")) return "gif";
  if (hex.startsWith("52494646") && hex.slice(16) === "57454250") return "webp";
  return null;
}

/**
 * Saves to local disk and returns the public URL. This function is the only place
 * to change when moving to S3 or Cloudinary.
 */
export async function saveImage(file) {
  const extension = extensionFor(file.buffer);
  if (!extension) throw new AppError(400, "Only PNG, JPG, GIF or WebP images are allowed");

  const filename = `${randomUUID()}.${extension}`;
  await fs.mkdir(config.uploadDir, { recursive: true });
  await fs.writeFile(path.join(config.uploadDir, filename), file.buffer);
  return `/uploads/${filename}`;
}
