const fmt = (options) => (value) => new Intl.DateTimeFormat("en-IN", options).format(new Date(value));

export const formatDate = fmt({ day: "numeric", month: "short", year: "numeric" });
export const formatLongDate = fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const formatTime = fmt({ hour: "numeric", minute: "2-digit" });
export const formatDateTime = fmt({ day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

const pad = (n) => String(n).padStart(2, "0");

/** ISO string -> parts for <input type="date"> and <input type="time">, in local time. */
export function toInputParts(value) {
  if (!value) return { date: "", time: "" };
  const d = new Date(value);
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

/** For <input type="datetime-local">. */
export function toLocalInput(value) {
  const { date, time } = toInputParts(value);
  return date ? `${date}T${time}` : "";
}

export const fromLocalInput = (value) => (value ? new Date(value).toISOString() : null);

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

/** Black or white, whichever is readable on the given background colour. */
export function readableOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? "#111827" : "#ffffff";
}
