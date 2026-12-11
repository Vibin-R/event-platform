/** Event management. Every route here is behind requireOrganization. */
import { Router } from "express";
import { loadOwnEvent } from "../middleware/auth.js";
import { Event } from "../models/Event.js";
import { Registration } from "../models/Registration.js";
import { defaultFormFields, defaultPage } from "../services/defaults.js";
import { registrationState, seatsRemaining, ticketAvailability } from "../services/eventState.js";
import { AppError } from "../utils/errors.js";
import { detailsSchema, formSchema, pageSchema, parse, ticketsSchema } from "../utils/schemas.js";
import { uniqueSlug } from "../utils/slug.js";
import { participantRouter } from "./participants.js";

export const eventRouter = Router();

const present = (event) => ({
  ...event.toObject(),
  registration: registrationState(event),
  seatsRemaining: seatsRemaining(event),
});

eventRouter.get("/", async (req, res) => {
  const events = await Event.find({ organization: req.organization._id }).sort({ startsAt: -1 }).select("-page -formFields");
  res.json({ events: events.map(present) });
});

eventRouter.post("/", async (req, res) => {
  const details = parse(detailsSchema, req.body);

  // The unique index is the real guarantee; retry if two events grab one slug at once.
  for (let attempt = 0; ; attempt++) {
    try {
      const event = await Event.create({
        ...details,
        organization: req.organization._id,
        slug: await uniqueSlug(details.name),
        page: defaultPage(details),
        formFields: defaultFormFields(),
        tickets: [{ name: "General", quantity: 100 }],
        maxRegistrations: 100,
      });
      return res.status(201).json({ event: present(event) });
    } catch (error) {
      if (error.code !== 11000 || attempt >= 3) throw error;
    }
  }
});

eventRouter.use("/:eventId", loadOwnEvent);
eventRouter.use("/:eventId/registrations", participantRouter);

eventRouter.get("/:eventId", (req, res) => res.json({ event: present(req.event) }));

eventRouter.put("/:eventId/details", async (req, res) => {
  // The slug is left unchanged so links that were already shared keep working.
  req.event.set(parse(detailsSchema, req.body));
  await req.event.save();
  res.json({ event: present(req.event) });
});

eventRouter.put("/:eventId/page", async (req, res) => {
  req.event.page = parse(pageSchema, req.body);
  await req.event.save();
  res.json({ event: present(req.event) });
});

eventRouter.put("/:eventId/form", async (req, res) => {
  req.event.formFields = parse(formSchema, req.body).fields;
  await req.event.save();
  res.json({ event: present(req.event) });
});

eventRouter.put("/:eventId/tickets", async (req, res) => {
  const input = parse(ticketsSchema, req.body);
  const event = req.event;

  // Seats already taken are carried over; they can never be edited away.
  const tickets = input.tickets.map((ticket) => {
    const existing = ticket._id && event.tickets.id(ticket._id);
    if (ticket._id && !existing) throw new AppError(400, "Unknown ticket category");
    const sold = existing?.sold ?? 0;
    if (ticket.quantity < sold) {
      throw new AppError(400, `"${ticket.name}" already has ${sold} registrations; quantity cannot be lower`);
    }
    return { ...ticket, sold };
  });

  const kept = new Set(input.tickets.map((t) => t._id));
  const removed = event.tickets.find((t) => t.sold > 0 && !kept.has(String(t._id)));
  if (removed) throw new AppError(400, `"${removed.name}" has registrations and cannot be removed`);

  if (input.maxRegistrations < event.registeredCount) {
    throw new AppError(400, `${event.registeredCount} people have already registered; the limit cannot be lower`);
  }

  // Only save if nobody registered while we were checking (optimistic concurrency).
  const updated = await Event.findOneAndUpdate(
    { _id: event._id, registeredCount: event.registeredCount },
    { $set: { ...input, tickets } },
    { returnDocument: "after", runValidators: true },
  );
  if (!updated) throw new AppError(409, "Someone just registered. Please save again.");
  res.json({ event: present(updated) });
});

function assertPublishable(event) {
  if (event.takenDown) throw new AppError(403, "This event was taken down by the platform admin");
  if (event.status === "cancelled") throw new AppError(409, "A cancelled event cannot be published");
  if (event.endsAt <= new Date()) throw new AppError(409, "Update the date: this event is already over");
  if (event.tickets.length === 0) throw new AppError(409, "Add a ticket category first");
}

const ACTIONS = {
  publish: (event) => {
    assertPublishable(event);
    event.status = "published";
  },
  unpublish: (event) => {
    if (event.status !== "published") throw new AppError(409, "This event is not published");
    event.status = "draft";
  },
  "close-registrations": (event) => {
    event.registrationClosed = true;
  },
  "open-registrations": (event) => {
    event.registrationClosed = false;
  },
  cancel: (event) => {
    event.status = "cancelled";
  },
};

eventRouter.post("/:eventId/actions/:action", async (req, res) => {
  const { action } = req.params;
  if (!Object.hasOwn(ACTIONS, action)) throw new AppError(404, "Unknown action");
  ACTIONS[action](req.event);
  await req.event.save();
  res.json({ event: present(req.event) });
});

eventRouter.delete("/:eventId", async (req, res) => {
  await Registration.deleteMany({ event: req.event._id });
  await req.event.deleteOne();
  res.status(204).end();
});

eventRouter.get("/:eventId/stats", async (req, res) => {
  const { event } = req;
  const overTime = await Registration.aggregate([
    { $match: { event: event._id } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: req.app.get("timeZone") } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  res.json({
    total: event.registeredCount,
    seatsRemaining: seatsRemaining(event),
    maxRegistrations: event.maxRegistrations,
    tickets: ticketAvailability(event),
    overTime: overTime.map((d) => ({ date: d._id, count: d.count })),
  });
});
