/** Every request body is checked here before it reaches the database. */
import { z } from "zod";
import { EVENT_CATEGORIES, FIELD_TYPES, FONTS, SECTION_TYPES, TEMPLATES, TYPES_WITH_OPTIONS } from "../../../shared/constants.js";
import { EMAIL_PATTERN, isPhone } from "../../../shared/formRules.js";
import { AppError } from "./errors.js";

export function parse(schema, data) {
  const result = schema.safeParse(data ?? {});
  if (result.success) return result.data;

  const fields = {};
  for (const issue of result.error.issues) {
    fields[issue.path.join(".")] ??= issue.message;
  }
  const [path, message] = Object.entries(fields)[0];
  throw new AppError(400, path ? `${path}: ${message}` : message, fields);
}

const text = (max) => z.string().trim().max(max, `Must be at most ${max} characters`);
const required = (max, label) => text(max).min(1, `${label} is required`);
const email = z.string().trim().toLowerCase().regex(EMAIL_PATTERN, "Enter a valid email address");
const phone = z.string().trim().refine(isPhone, "Enter a valid phone number");
const optionalPhone = z.string().trim().refine((v) => v === "" || isPhone(v), "Enter a valid phone number");
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #4f46e5");

// Only http(s) links: blocks "javascript:" URLs from ending up on a public page.
const link = text(500).refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "Must start with http:// or https://");
const image = text(500).refine(
  (v) => v === "" || /^\/uploads\/[\w.-]+$/.test(v) || /^https?:\/\/\S+$/i.test(v),
  "Invalid image",
);

export const signupSchema = z.object({
  name: required(100, "Organization name"),
  email,
  phone,
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .max(72, "Use at most 72 characters")
    .regex(/[A-Za-z]/, "Include at least one letter")
    .regex(/[0-9]/, "Include at least one number"),
  description: text(1000).default(""),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required").max(200),
});

const date = (label) => z.coerce.date({ error: `${label} is required` });

export const detailsSchema = z
  .object({
    name: required(120, "Event name"),
    description: required(5000, "Description"),
    category: z.enum(EVENT_CATEGORIES, { error: "Choose a category" }),
    startsAt: date("Start time"),
    endsAt: date("End time"),
    mode: z.enum(["offline", "online"]),
    venue: text(300).default(""),
    onlineLink: link.default(""),
    organizerName: required(120, "Organizer name"),
    organizerDetails: text(1000).default(""),
    contactEmail: email,
    contactPhone: optionalPhone.default(""),
    bannerUrl: image.default(""),
    logoUrl: image.default(""),
    videoUrl: link.default(""),
  })
  .refine((e) => e.endsAt > e.startsAt, { path: ["endsAt"], message: "End time must be after the start time" })
  .refine((e) => e.mode === "online" || e.venue, { path: ["venue"], message: "Venue is required for offline events" });

const sectionItem = z.object({
  title: text(200).default(""),
  subtitle: text(200).default(""),
  text: text(2000).default(""),
  image: image.default(""),
  link: link.default(""),
});

export const pageSchema = z.object({
  template: z.enum(TEMPLATES.map((t) => t.value)),
  theme: z.object({
    primaryColor: hexColor,
    backgroundColor: hexColor,
    textColor: hexColor,
    font: z.enum(FONTS.map((f) => f.value)),
    corners: z.enum(["rounded", "square"]),
  }),
  headline: text(150).default(""),
  subheadline: text(300).default(""),
  highlights: z.array(required(150, "Highlight")).max(12).default([]),
  sections: z
    .array(
      z.object({
        id: required(40, "Section id"),
        type: z.enum(SECTION_TYPES.map((s) => s.value)),
        title: text(150).default(""),
        content: text(5000).default(""),
        items: z.array(sectionItem).max(40).default([]),
      }),
    )
    .max(20),
});

const fieldSchema = z
  .object({
    id: z.string().regex(/^[\w-]{1,40}$/),
    key: z.enum(["name", "email", "phone"]).nullable().default(null),
    label: required(100, "Field label"),
    type: z.enum(FIELD_TYPES.map((f) => f.value)),
    required: z.boolean(),
    placeholder: text(150).default(""),
    options: z.array(required(100, "Option")).max(50).default([]),
    min: z.number().nullable().default(null),
    max: z.number().nullable().default(null),
  })
  .refine((f) => !TYPES_WITH_OPTIONS.includes(f.type) || f.options.length > 0, {
    path: ["options"],
    message: "Add at least one option",
  })
  .refine((f) => new Set(f.options).size === f.options.length, { path: ["options"], message: "Options must be unique" })
  .refine((f) => f.min === null || f.max === null || f.min <= f.max, {
    path: ["max"],
    message: "Maximum must not be less than minimum",
  });

export const formSchema = z.object({
  fields: z
    .array(fieldSchema)
    .max(40)
    .superRefine((fields, ctx) => {
      const fail = (message) => ctx.addIssue({ code: "custom", message });
      if (new Set(fields.map((f) => f.id)).size !== fields.length) fail("Field ids must be unique");

      const name = fields.filter((f) => f.key === "name");
      const mail = fields.filter((f) => f.key === "email");
      if (name.length !== 1 || !name[0].required || name[0].type !== "text") fail("A required Full name field is needed");
      if (mail.length !== 1 || !mail[0].required || mail[0].type !== "email") fail("A required Email field is needed");
      if (fields.filter((f) => f.key === "phone").length > 1) fail("Only one primary phone field is allowed");
    }),
});

const optionalDate = z.preprocess((v) => (v === "" || v === undefined ? null : v), z.coerce.date().nullable());

export const ticketsSchema = z
  .object({
    tickets: z
      .array(
        z.object({
          _id: z.string().regex(/^[a-f0-9]{24}$/).optional(),
          name: required(60, "Category name"),
          description: text(200).default(""),
          quantity: z.number().int("Whole numbers only").min(1, "At least 1 seat").max(100000),
        }),
      )
      .min(1, "Add at least one ticket category")
      .max(20),
    maxRegistrations: z.number().int().min(1, "At least 1").max(100000),
    registrationStart: optionalDate,
    registrationEnd: optionalDate,
  })
  .refine((t) => new Set(t.tickets.map((x) => x.name.toLowerCase())).size === t.tickets.length, {
    path: ["tickets"],
    message: "Category names must be unique",
  })
  .refine((t) => !t.registrationStart || !t.registrationEnd || t.registrationEnd > t.registrationStart, {
    path: ["registrationEnd"],
    message: "Registration must end after it starts",
  });

export const registerSchema = z.object({
  ticketId: z.string().regex(/^[a-f0-9]{24}$/, "Choose a ticket category"),
  answers: z.record(z.string(), z.union([z.string(), z.number(), z.array(z.string())])),
});
