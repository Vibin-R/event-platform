import nodemailer from "nodemailer";
import { config } from "../config.js";
import { escapeHtml, formatDateTime } from "../utils/format.js";

// Without SMTP settings the email is printed to the console, so the app works out of the box.
const transport = nodemailer.createTransport(config.smtp ?? { jsonTransport: true });

export async function sendConfirmation(event, registration) {
  const link = `${config.appUrl}/registration/${registration.registrationId}`;
  const where = event.mode === "online" ? event.onlineLink || "Online" : event.venue;
  const rows = [
    ["Registration ID", registration.registrationId],
    ["Ticket", registration.ticketName],
    ["When", formatDateTime(event.startsAt)],
    ["Where", where],
  ];

  await transport.sendMail({
    from: config.mailFrom,
    to: registration.email,
    subject: `You're registered: ${event.name}`,
    text: [
      `Hi ${registration.name},`,
      `Your registration for ${event.name} is confirmed.`,
      ...rows.map(([k, v]) => `${k}: ${v}`),
      `View your ticket: ${link}`,
    ].join("\n"),
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto">
        <h2>You're registered!</h2>
        <p>Hi ${escapeHtml(registration.name)}, your place at <b>${escapeHtml(event.name)}</b> is confirmed.</p>
        <table cellpadding="6">${rows
          .map(([k, v]) => `<tr><td style="color:#666">${k}</td><td><b>${escapeHtml(v)}</b></td></tr>`)
          .join("")}</table>
        <p><a href="${escapeHtml(link)}">View your ticket</a></p>
      </div>`,
  });

  if (!config.smtp && !config.isTest) {
    console.log(`[email] (no SMTP configured) confirmation for ${registration.email}: ${link}`);
  }
}
