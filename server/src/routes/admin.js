/** Platform owner: sees everything, can deactivate organizations and take events down. */
import bcrypt from "bcryptjs";
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { endSession, requireAdmin, startSession } from "../middleware/auth.js";
import { Admin } from "../models/Admin.js";
import { Event } from "../models/Event.js";
import { Organization } from "../models/Organization.js";
import { Registration } from "../models/Registration.js";
import { AppError, notFound } from "../utils/errors.js";
import { loginSchema, parse } from "../utils/schemas.js";

export const adminRouter = Router();

adminRouter.post("/login", async (req, res) => {
  const { email, password } = parse(loginSchema, req.body);
  const admin = await Admin.findOne({ email }).select("+passwordHash");
  if (!admin || !(await bcrypt.compare(password, admin.passwordHash))) {
    throw new AppError(401, "Incorrect email or password");
  }
  startSession(res, admin._id, "admin");
  res.json({ admin: { email: admin.email } });
});

adminRouter.post("/logout", (req, res) => {
  endSession(res, "admin");
  res.status(204).end();
});

adminRouter.use(requireAdmin);

adminRouter.get("/overview", async (req, res) => {
  const [organizations, events, totalRegistrations, perOrganization] = await Promise.all([
    Organization.find().sort({ createdAt: -1 }),
    Event.find().sort({ createdAt: -1 }).select("name slug status takenDown takedownReason startsAt registeredCount organization")
      .populate("organization", "name"),
    Registration.countDocuments(),
    Event.aggregate([{ $group: { _id: "$organization", events: { $sum: 1 }, registrations: { $sum: "$registeredCount" } } }]),
  ]);

  const counts = new Map(perOrganization.map((c) => [String(c._id), c]));
  res.json({
    stats: { organizations: organizations.length, events: events.length, registrations: totalRegistrations },
    organizations: organizations.map((o) => ({
      ...o.toProfile(),
      events: counts.get(String(o._id))?.events ?? 0,
      registrations: counts.get(String(o._id))?.registrations ?? 0,
    })),
    events,
  });
});

async function updateById(Model, id, update, label) {
  const doc = mongoose.isValidObjectId(id) && (await Model.findByIdAndUpdate(id, update, { returnDocument: "after" }));
  if (!doc) throw notFound(label);
}

adminRouter.patch("/organizations/:id", async (req, res) => {
  const { isActive } = parse(z.object({ isActive: z.boolean() }), req.body);
  await updateById(Organization, req.params.id, { isActive }, "Organization");
  res.status(204).end();
});

adminRouter.patch("/events/:id", async (req, res) => {
  const { takenDown, reason } = parse(z.object({ takenDown: z.boolean(), reason: z.string().max(300).default("") }), req.body);
  await updateById(Event, req.params.id, { takenDown, takedownReason: takenDown ? reason : "" }, "Event");
  res.status(204).end();
});
