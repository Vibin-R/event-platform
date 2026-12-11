import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { checkAnswers } from "../../../shared/formRules.js";
import { Event } from "../models/Event.js";
import { Registration } from "../models/Registration.js";
import { AppError } from "../utils/errors.js";
import { registrationState } from "./eventState.js";

// No 0/O or 1/I, so the ID is easy to read aloud at a check-in desk.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newRegistrationId = () => "REG-" + Array.from(randomBytes(10), (b) => ALPHABET[b % 32]).join("");

/**
 * Takes one seat, or returns null.
 *
 * The capacity check and the increment are ONE atomic MongoDB update, so two
 * people can never both take the last seat. (Reading the count first and saving
 * afterwards would allow exactly that.)
 */
async function reserveSeat(eventId, ticketId, now) {
  return Event.findOneAndUpdate(
    {
      _id: eventId,
      status: "published",
      registrationClosed: false,
      takenDown: false,
      endsAt: { $gt: now },
      $and: [
        { $or: [{ registrationStart: null }, { registrationStart: { $lte: now } }] },
        { $or: [{ registrationEnd: null }, { registrationEnd: { $gt: now } }] },
      ],
      $expr: {
        $and: [
          { $lt: ["$registeredCount", "$maxRegistrations"] },
          {
            $anyElementTrue: {
              $map: {
                input: "$tickets",
                as: "t",
                in: { $and: [{ $eq: ["$$t._id", ticketId] }, { $lt: ["$$t.sold", "$$t.quantity"] }] },
              },
            },
          },
        ],
      },
    },
    { $inc: { registeredCount: 1, "tickets.$[chosen].sold": 1 } },
    { arrayFilters: [{ "chosen._id": ticketId }], returnDocument: "after" },
  );
}

const releaseSeat = (eventId, ticketId) =>
  Event.updateOne(
    { _id: eventId },
    { $inc: { registeredCount: -1, "tickets.$[chosen].sold": -1 } },
    { arrayFilters: [{ "chosen._id": ticketId }] },
  );

export async function register(event, { ticketId, answers }) {
  const state = registrationState(event);
  if (!state.open) throw new AppError(409, state.message);

  const ticket = event.tickets.id(ticketId);
  if (!ticket) throw new AppError(400, "Choose a ticket category", { ticketId: "Choose a ticket category" });

  const { values, errors, ok } = checkAnswers(event.formFields, answers);
  if (!ok) throw new AppError(400, "Please fix the highlighted fields", errors);

  const byKey = (key) => values[event.formFields.find((f) => f.key === key)?.id] ?? "";
  const email = byKey("email").toLowerCase();
  const duplicate = () => new AppError(409, "This email is already registered for this event");
  if (await Registration.exists({ event: event._id, email })) throw duplicate();

  const ticketObjectId = new mongoose.Types.ObjectId(ticketId);
  if (!(await reserveSeat(event._id, ticketObjectId, new Date()))) {
    throw new AppError(409, `Sorry, no seats are left in "${ticket.name}"`);
  }

  try {
    return await Registration.create({
      registrationId: newRegistrationId(),
      event: event._id,
      organization: event.organization._id ?? event.organization,
      ticketId: ticketObjectId,
      ticketName: ticket.name,
      name: byKey("name"),
      email,
      phone: byKey("phone"),
      answers: event.formFields.map((f) => ({ fieldId: f.id, label: f.label, type: f.type, value: values[f.id] })),
    });
  } catch (error) {
    await releaseSeat(event._id, ticketObjectId); // give the seat back
    // Two requests with the same email at the same moment: the unique index stops the second.
    if (error.code === 11000 && error.keyPattern?.email) throw duplicate();
    throw error;
  }
}
