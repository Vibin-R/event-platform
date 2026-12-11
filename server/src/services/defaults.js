import { randomUUID } from "node:crypto";

const section = (type, title, extra = {}) => ({ id: randomUUID(), type, title, content: "", items: [], ...extra });

/** A new event starts with a usable page and form, so the organizer only has to edit. */
export function defaultPage(details) {
  return {
    headline: details.name,
    subheadline: "",
    highlights: [],
    sections: [
      section("about", "About the Event", { content: details.description }),
      section("schedule", "Event Schedule"),
      section("venue", "Venue Details"),
      section("faq", "FAQs"),
      section("contact", "Contact Information"),
    ],
  };
}

export function defaultFormFields() {
  const field = (key, label, type, required) => ({ id: key, key, label, type, required, options: [] });
  return [
    field("name", "Full name", "text", true),
    field("email", "Email", "email", true),
    field("phone", "Phone", "phone", true),
  ];
}
