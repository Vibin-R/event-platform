/** Whether people can register right now, and if not, why. */
export function registrationState(event, now = new Date()) {
  const closed = (reason, message) => ({ open: false, reason, message });

  if (event.status === "cancelled") return closed("cancelled", "This event has been cancelled.");
  if (event.status !== "published") return closed("unpublished", "This event is not published yet.");
  if (event.registrationClosed) return closed("closed", "The organizer has closed registrations.");
  if (event.endsAt <= now) return closed("ended", "This event has already ended.");
  if (event.registrationEnd && event.registrationEnd <= now) return closed("deadline", "Registration has ended.");
  if (event.registrationStart && event.registrationStart > now)
    return closed("not_started", "Registration has not opened yet.");
  if (seatsRemaining(event) === 0) return closed("sold_out", "All seats have been taken.");

  return { open: true, reason: null, message: "" };
}

/** Limited both by the event-wide maximum and by what is left in the categories. */
export function seatsRemaining(event) {
  const inCategories = event.tickets.reduce((sum, t) => sum + Math.max(0, t.quantity - t.sold), 0);
  return Math.max(0, Math.min(event.maxRegistrations - event.registeredCount, inCategories));
}

export function ticketAvailability(event) {
  const eventLeft = Math.max(0, event.maxRegistrations - event.registeredCount);
  return event.tickets.map((t) => ({
    _id: t._id,
    name: t.name,
    description: t.description,
    quantity: t.quantity,
    sold: t.sold,
    remaining: Math.max(0, Math.min(t.quantity - t.sold, eventLeft)),
  }));
}
