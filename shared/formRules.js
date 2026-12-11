/**
 * Validation for the dynamic registration form.
 * The browser runs this for instant feedback; the server runs the same code
 * because the browser can never be trusted.
 */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS = /^\+?[0-9\s\-()]+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isPhone(value) {
  const digits = value.replace(/\D/g, "").length;
  return PHONE_CHARS.test(value) && digits >= 7 && digits <= 15;
}

const isSet = (n) => n !== null && n !== undefined && n !== "";

/** Returns { value, error }. `value` is the cleaned answer to store. */
export function checkField(field, raw) {
  if (field.type === "checkbox") {
    const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
    const value = [...new Set(list.map(String))];
    if (value.some((v) => !field.options.includes(v))) return { value, error: "Choose from the listed options" };
    if (field.required && value.length === 0) return { value, error: "Select at least one option" };
    return { value, error: null };
  }

  const value = typeof raw === "string" || typeof raw === "number" ? String(raw).trim() : "";
  if (!value) return { value, error: field.required ? "This field is required" : null };

  const fail = (error) => ({ value, error });
  const maxAllowed = field.type === "textarea" ? 2000 : 300;
  if (value.length > maxAllowed) return fail(`Must be at most ${maxAllowed} characters`);

  switch (field.type) {
    case "email":
      if (!EMAIL_PATTERN.test(value)) return fail("Enter a valid email address");
      break;
    case "phone":
      if (!isPhone(value)) return fail("Enter a valid phone number");
      break;
    case "number": {
      const n = Number(value);
      if (!Number.isFinite(n)) return fail("Enter a number");
      if (isSet(field.min) && n < field.min) return fail(`Must be at least ${field.min}`);
      if (isSet(field.max) && n > field.max) return fail(`Must be at most ${field.max}`);
      break;
    }
    case "date":
      if (!DATE_PATTERN.test(value) || Number.isNaN(Date.parse(value))) return fail("Enter a valid date");
      break;
    case "dropdown":
    case "radio":
      if (!field.options.includes(value)) return fail("Choose from the listed options");
      break;
    case "text":
    case "textarea":
      if (isSet(field.min) && value.length < field.min) return fail(`Must be at least ${field.min} characters`);
      if (isSet(field.max) && value.length > field.max) return fail(`Must be at most ${field.max} characters`);
      break;
  }
  return { value, error: null };
}

/** Validates a whole submission against the event's form definition. */
export function checkAnswers(fields, answers = {}) {
  const errors = {};
  const values = {};
  for (const field of fields) {
    const { value, error } = checkField(field, answers[field.id]);
    values[field.id] = value;
    if (error) errors[field.id] = error;
  }
  return { values, errors, ok: Object.keys(errors).length === 0 };
}
