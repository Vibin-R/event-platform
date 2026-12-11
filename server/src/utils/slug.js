import { Event } from "../models/Event.js";
import { escapeRegex } from "./format.js";

export function slugify(name) {
  const slug = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 60)
    .replace(/^-+|-+$/g, "");
  return slug || "event";
}

/** "TechFest 2027" -> techfest-2027, then techfest-2027-2, techfest-2027-3 ... */
export async function uniqueSlug(name) {
  const base = slugify(name);
  const existing = await Event.find({ slug: new RegExp(`^${escapeRegex(base)}(-\\d+)?$`) }).select("slug");
  const taken = new Set(existing.map((e) => e.slug));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}
