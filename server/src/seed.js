/**
 * `npm run seed` — creates the demo organization, one published event with
 * registrations, and the admin account. Safe to run again.
 */
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { config } from "./config.js";
import { connectDatabase, ensureAdmin } from "./db.js";
import { Event } from "./models/Event.js";
import { Organization } from "./models/Organization.js";
import { Registration } from "./models/Registration.js";
import { register } from "./services/registration.js";

const DEMO = { email: "demo@eventhub.test", password: "Demo@12345" };

if (config.isProduction) {
  console.error("Refusing to seed demo accounts in production.");
  process.exit(1);
}

await connectDatabase();
await ensureAdmin();

let organization = await Organization.findOne({ email: DEMO.email });
if (!organization) {
  organization = await Organization.create({
    name: "Northwind Tech Society",
    email: DEMO.email,
    phone: "+91 98765 43210",
    description: "A student community that runs hackathons, workshops and talks.",
    passwordHash: await bcrypt.hash(DEMO.password, 12),
  });
}

if (!(await Event.exists({ slug: "techfest-2027" }))) {
  const inDays = (days, hour) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(hour, 0, 0, 0);
    return d;
  };
  const section = (type, title, content = "", items = []) => ({ id: randomUUID(), type, title, content, items });
  const item = (title, subtitle = "", text = "") => ({ title, subtitle, text, image: "", link: "" });

  const event = await Event.create({
    organization: organization._id,
    slug: "techfest-2027",
    name: "TechFest 2027",
    description: "A full day of talks, workshops and a hack sprint for students and early-career developers.",
    category: "Conference",
    startsAt: inDays(45, 9),
    endsAt: inDays(45, 18),
    mode: "offline",
    venue: "Main Auditorium, City Convention Centre, Chennai",
    organizerName: organization.name,
    contactEmail: DEMO.email,
    contactPhone: "+91 98765 43210",
    page: {
      template: "classic",
      headline: "TechFest 2027",
      subheadline: "Build, learn and meet the people shaping what comes next.",
      highlights: ["12 speakers from industry", "Hands-on AI workshop", "Free lunch and swag", "Certificate for all"],
      sections: [
        section("about", "About the Event", "TechFest is our flagship annual gathering. Come for the talks, stay for the hallway conversations."),
        section("schedule", "Event Schedule", "", [
          item("Opening keynote", "09:00 – 10:00", "Where software is heading next."),
          item("Workshop: Building with AI", "10:30 – 13:00", "Bring a laptop."),
          item("Hack sprint", "14:00 – 17:00", "Teams of up to four."),
        ]),
        section("speakers", "Speakers", "", [
          item("Priya Raman", "Principal Engineer", "Distributed systems and reliability."),
          item("Arjun Mehta", "Founder", "From side project to company."),
          item("Sara Thomas", "Design Lead", "Designing for real people."),
        ]),
        section("sponsors", "Our Sponsors", "", [item("Acme Cloud", "Gold"), item("Pixel Labs", "Silver")]),
        section("venue", "Venue Details", "Five minutes from Central metro station. Parking is available."),
        section("faq", "FAQs", "", [
          item("Is it really free?", "", "Yes. Registration is free for everyone."),
          item("Who can attend?", "", "Students and working professionals."),
        ]),
        section("contact", "Contact Information", "Questions? Write to us any time."),
      ],
    },
    formFields: [
      { id: "name", key: "name", label: "Full name", type: "text", required: true },
      { id: "email", key: "email", label: "Email", type: "email", required: true },
      { id: "phone", key: "phone", label: "Phone", type: "phone", required: true },
      { id: "college", label: "College / University", type: "text", required: false },
      { id: "year", label: "Year of study", type: "dropdown", required: false, options: ["1st", "2nd", "3rd", "4th", "Working professional"] },
      { id: "interests", label: "Interests", type: "checkbox", required: false, options: ["AI", "Web", "Cloud", "Design"] },
    ],
    tickets: [
      { name: "General", description: "Open to everyone", quantity: 150 },
      { name: "Student Pass", description: "Bring your college ID", quantity: 100 },
      { name: "VIP", description: "Front row and speaker lunch", quantity: 10 },
    ],
    maxRegistrations: 250,
    status: "published",
  });

  const people = ["Aisha Khan", "Ben Joseph", "Chitra Iyer", "Dev Patel", "Elena D'Souza", "Farhan Ali", "Gita Nair", "Harish Kumar", "Isha Verma", "Jai Singh", "Kavya Menon", "Liam Fernandes"];
  for (const [i, name] of people.entries()) {
    const fresh = await Event.findById(event._id);
    const registration = await register(fresh, {
      ticketId: String(fresh.tickets[i % 7 === 0 ? 2 : i % 2].id),
      answers: {
        name,
        email: `${name.split(" ")[0].toLowerCase()}@example.com`,
        phone: `+91 90000 ${String(10000 + i)}`,
        college: "Anna University",
        year: ["1st", "2nd", "3rd", "4th"][i % 4],
        interests: i % 2 ? ["AI", "Web"] : ["Cloud"],
      },
    });
    // Spread the dates so the chart has something to show.
    const createdAt = new Date(Date.now() - ((people.length - i) % 7) * 86_400_000);
    await Registration.collection.updateOne({ _id: registration._id }, { $set: { createdAt } });
  }
}

console.log("Seed complete.");
console.log(`  Organization: ${DEMO.email} / ${DEMO.password}`);
console.log(`  Admin:        ${config.admin.email} / ${config.admin.password}   (separate login at ${config.appUrl}/admin)`);
console.log(`  Public page:  ${config.appUrl}/event/techfest-2027`);
await mongoose.disconnect();
