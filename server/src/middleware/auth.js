import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { config } from "../config.js";
import { Admin } from "../models/Admin.js";
import { Event } from "../models/Event.js";
import { Organization } from "../models/Organization.js";
import { AppError, notFound } from "../utils/errors.js";

// Separate cookies, so an admin session and an organization session never mix.
const COOKIES = { organization: "session", admin: "admin_session" };
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true, // JavaScript cannot read it, so XSS cannot steal it
  sameSite: "lax", // not sent on cross-site POSTs (CSRF protection)
  secure: config.isProduction,
};

export function startSession(res, id, role) {
  const token = jwt.sign({ sub: String(id), role }, config.jwtSecret, { expiresIn: "7d" });
  res.cookie(COOKIES[role], token, { ...cookieOptions, maxAge: MAX_AGE_MS });
}

export function endSession(res, role) {
  res.clearCookie(COOKIES[role], cookieOptions);
}

function readSession(req, role) {
  try {
    const payload = jwt.verify(req.cookies?.[COOKIES[role]] ?? "", config.jwtSecret);
    return payload.role === role ? payload.sub : null;
  } catch {
    return null;
  }
}

export async function requireOrganization(req, res, next) {
  const id = readSession(req, "organization");
  const organization = id && (await Organization.findById(id));
  if (!organization) throw new AppError(401, "Please log in to continue");
  if (!organization.isActive) throw new AppError(403, "This account has been deactivated");
  req.organization = organization;
  next();
}

export async function requireAdmin(req, res, next) {
  const id = readSession(req, "admin");
  const admin = id && (await Admin.findById(id));
  if (!admin) throw new AppError(401, "Admin login required");
  req.admin = admin;
  next();
}

/**
 * The single gate for access control between organizations: the event is looked
 * up by id AND owner. Someone else's event looks exactly like a missing one.
 */
export async function loadOwnEvent(req, res, next) {
  const { eventId } = req.params;
  const event =
    mongoose.isValidObjectId(eventId) &&
    (await Event.findOne({ _id: eventId, organization: req.organization._id }));
  if (!event) throw notFound("Event");
  req.event = event;
  next();
}
