/** Mounted under /api/events/:eventId/registrations, after the ownership check. */
import { Router } from "express";
import mongoose from "mongoose";
import { Registration } from "../models/Registration.js";
import { notFound } from "../utils/errors.js";
import { csvRow, escapeRegex, formatDateTime } from "../utils/format.js";

export const participantRouter = Router();

/** `from` and `to` are ISO timestamps built by the browser, so they follow the viewer's timezone. */
function buildFilter(eventId, query) {
  const filter = { event: eventId };
  const search = typeof query.search === "string" ? query.search.trim().slice(0, 100) : "";
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: pattern }, { email: pattern }, { phone: pattern }];
  }
  if (mongoose.isValidObjectId(query.ticket)) filter.ticketId = query.ticket;

  const from = new Date(query.from ?? "");
  const to = new Date(query.to ?? "");
  if (!Number.isNaN(+from)) filter.createdAt = { ...filter.createdAt, $gte: from };
  if (!Number.isNaN(+to)) filter.createdAt = { ...filter.createdAt, $lte: to };
  return filter;
}

participantRouter.get("/", async (req, res) => {
  const filter = buildFilter(req.event._id, req.query);
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = 20;

  const [items, total] = await Promise.all([
    Registration.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Registration.countDocuments(filter),
  ]);

  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

participantRouter.get("/export", async (req, res) => {
  const filter = buildFilter(req.event._id, req.query);

  // Columns: current form fields, plus any since-removed fields that old answers still have.
  const columns = new Map(req.event.formFields.map((f) => [f.id, f.label]));
  for (const removed of await Registration.aggregate([
    { $match: { event: req.event._id } },
    { $unwind: "$answers" },
    { $group: { _id: "$answers.fieldId", label: { $first: "$answers.label" } } },
  ])) {
    if (!columns.has(removed._id)) columns.set(removed._id, removed.label);
  }

  res.attachment(`${req.event.slug}-participants.csv`);
  res.type("text/csv; charset=utf-8");
  // BOM so Excel reads non-English characters correctly.
  res.write("﻿" + csvRow(["Registration ID", "Ticket", "Registered at", ...columns.values()]) + "\r\n");

  // Streamed one row at a time, so large events do not fill up server memory.
  for await (const r of Registration.find(filter).sort({ createdAt: 1 }).lean().cursor()) {
    const answers = new Map(r.answers.map((a) => [a.fieldId, a.value]));
    const cells = [...columns.keys()].map((id) => {
      const value = answers.get(id);
      return Array.isArray(value) ? value.join("; ") : value;
    });
    res.write(csvRow([r.registrationId, r.ticketName, formatDateTime(r.createdAt), ...cells]) + "\r\n");
  }
  res.end();
});

participantRouter.get("/:registrationId", async (req, res) => {
  const item = await Registration.findOne({ event: req.event._id, registrationId: req.params.registrationId });
  if (!item) throw notFound("Registration");
  res.json({ item });
});
