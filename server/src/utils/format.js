import { config } from "../config.js";

export const formatDateTime = (date) =>
  new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: config.timeZone }).format(date);

export const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function csvRow(cells) {
  return cells
    .map((cell) => {
      let text = String(cell ?? "");
      // Spreadsheets run cells starting with these as formulas ("CSV injection").
      if (/^[=+\-@\t\r]/.test(text) && !/^\+[\d\s\-()]+$/.test(text)) text = `'${text}`;
      return `"${text.replace(/"/g, '""')}"`;
    })
    .join(",");
}
