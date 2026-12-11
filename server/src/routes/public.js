/** No login needed. Only ever returns what a visitor is allowed to see. */
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import QRCode from "qrcode";
import { config } from "../config.js";
import { Event } from "../models/Event.js";
import { Registration } from "../models/Registration.js";
import { sendConfirmation } from "../services/email.js";
import { registrationState, seatsRemaining, ticketAvailability } from "../services/eventState.js";
import { register } from "../services/registration.js";
import { notFound } from "../utils/errors.js";
import { parse, registerSchema } from "../utils/schemas.js";

export const publicRouter = Router();

async function findPublicEvent(slug) {
  const event = await Event.findOne({ slug, status: { $in: ["published", "cancelled"] }, takenDown: false })
    .populate("organization", "name logoUrl description isActive");
  if (!event || !event.organization?.isActive) throw notFound("Event");
  return event;
}

function toPublic(event) {
  const { organization, registeredCount, maxRegistrations, takenDown, takedownReason, __v, ...rest } = event.toObject();
  return {
    ...rest,
    organization: { name: organization.name, logoUrl: organization.logoUrl, description: organization.description },
    // The online meeting link is only given to people who registered.
    onlineLink: "",
    tickets: ticketAvailability(event).map(({ _id, name, description, remaining }) => ({ _id, name, description, remaining })),
    seatsRemaining: seatsRemaining(event),
    registration: registrationState(event),
  };
}

publicRouter.get("/events/:slug", async (req, res) => {
  res.json({ event: toPublic(await findPublicEvent(req.params.slug)) });
});

const registerLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 50, // generous: a college or office shares one IP address
  skip: () => config.isTest,
  message: { error: "Too many attempts. Please try again in a few minutes." },
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

publicRouter.post("/events/:slug/register", registerLimit, async (req, res) => {
  const event = await findPublicEvent(req.params.slug);
  const registration = await register(event, parse(registerSchema, req.body));

  // Not awaited: a slow or broken mail server must not fail a successful registration.
  sendConfirmation(event, registration).catch((error) => console.error("[email] failed:", error.message));

  res.status(201).json({ registrationId: registration.registrationId });
});

// The registration ID is random and unguessable, so it works as the ticket's access key.
publicRouter.get("/registrations/:registrationId", async (req, res) => {
  const registration = await Registration.findOne({ registrationId: req.params.registrationId }).populate("event");
  if (!registration?.event) throw notFound("Registration");
  const { event } = registration;

  res.json({
    registration: {
      registrationId: registration.registrationId,
      name: registration.name,
      email: registration.email,
      ticketName: registration.ticketName,
      createdAt: registration.createdAt,
    },
    event: {
      name: event.name,
      slug: event.slug,
      startsAt: event.startsAt,
      endsAt: event.endsAt,
      mode: event.mode,
      venue: event.venue,
      onlineLink: event.onlineLink,
      status: event.status,
      primaryColor: event.page.theme.primaryColor,
    },
    qrCode: await QRCode.toDataURL(registration.registrationId, { width: 320, margin: 1 }),
  });
});
