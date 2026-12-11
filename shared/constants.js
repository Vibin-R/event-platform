// Values used by both the API and the React app.

export const EVENT_CATEGORIES = [
  "Conference",
  "Workshop",
  "Hackathon",
  "Meetup",
  "Seminar",
  "Cultural",
  "Sports",
  "Other",
];

export const FIELD_TYPES = [
  { value: "text", label: "Short text" },
  { value: "textarea", label: "Long text" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
  { value: "number", label: "Number" },
  { value: "dropdown", label: "Dropdown" },
  { value: "radio", label: "Radio buttons" },
  { value: "checkbox", label: "Checkboxes" },
  { value: "date", label: "Date" },
];

export const TYPES_WITH_OPTIONS = ["dropdown", "radio", "checkbox"];

export const SECTION_TYPES = [
  { value: "about", label: "About the Event" },
  { value: "schedule", label: "Event Schedule" },
  { value: "speakers", label: "Speakers / Guests" },
  { value: "sponsors", label: "Sponsors" },
  { value: "venue", label: "Venue Details" },
  { value: "faq", label: "FAQs" },
  { value: "contact", label: "Contact Information" },
  { value: "gallery", label: "Image Gallery" },
];

export const TEMPLATES = [
  { value: "classic", label: "Classic", hint: "Full-width banner with centred title" },
  { value: "split", label: "Split", hint: "Title on the left, banner on the right" },
  { value: "minimal", label: "Minimal", hint: "Typography first, quiet and clean" },
];

export const FONTS = [
  { value: "sans", label: "Modern sans", stack: "ui-sans-serif, system-ui, 'Segoe UI', Roboto, sans-serif" },
  { value: "serif", label: "Elegant serif", stack: "Georgia, Cambria, 'Times New Roman', serif" },
  { value: "rounded", label: "Friendly rounded", stack: "'Trebuchet MS', 'Segoe UI', Verdana, sans-serif" },
  { value: "mono", label: "Tech mono", stack: "ui-monospace, 'Cascadia Code', Consolas, monospace" },
];

export const DEFAULT_THEME = {
  primaryColor: "#1f6fd0",
  backgroundColor: "#ffffff",
  textColor: "#171717",
  font: "sans",
  corners: "rounded",
};
