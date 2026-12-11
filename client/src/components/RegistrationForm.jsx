/** Renders whatever fields the organizer defined, and validates them with the shared rules. */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { checkAnswers, checkField } from "../../../shared/formRules.js";
import { api } from "../lib/api.js";
import { readableOn } from "../lib/format.js";
import { Alert, Button, Field, cx } from "./ui.jsx";

const INPUT_TYPES = { text: "text", email: "email", phone: "tel", number: "number", date: "date" };

function Control({ field, value, onChange, onBlur, error }) {
  if (field.type === "radio" || field.type === "checkbox") {
    const multiple = field.type === "checkbox";
    const selected = multiple ? value || [] : value;
    return (
      <fieldset aria-invalid={error ? true : undefined}>
        <legend className="mb-1 text-sm font-medium text-neutral-700">
          {field.label} {field.required && <span className="text-red-500">*</span>}
        </legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {field.options.map((option) => (
            <label key={option} className="flex items-center gap-2 text-sm text-neutral-700">
              <input
                type={field.type}
                name={field.id}
                className="size-4 accent-brand-600"
                checked={multiple ? selected.includes(option) : selected === option}
                onChange={(e) =>
                  onChange(multiple ? (e.target.checked ? [...selected, option] : selected.filter((o) => o !== option)) : option)
                }
              />
              {option}
            </label>
          ))}
        </div>
        {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
      </fieldset>
    );
  }

  return (
    <Field label={field.label} required={field.required} error={error}>
      {(a11y) => {
        const common = { ...a11y, className: "input", value: value || "", onChange: (e) => onChange(e.target.value), onBlur };
        if (field.type === "textarea") return <textarea {...common} className="input min-h-24" placeholder={field.placeholder} />;
        if (field.type === "dropdown") {
          return (
            <select {...common}>
              <option value="">Select…</option>
              {field.options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          );
        }
        return <input {...common} type={INPUT_TYPES[field.type]} placeholder={field.placeholder} />;
      }}
    </Field>
  );
}

export function RegistrationForm({ event, preview, onSoldOut }) {
  const navigate = useNavigate();
  const available = event.tickets.filter((t) => (t.remaining ?? t.quantity) > 0);
  const [ticketId, setTicketId] = useState(available.length === 1 ? available[0]._id : "");
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const color = event.page.theme.primaryColor;

  const setAnswer = (field, value) => {
    setAnswers((a) => ({ ...a, [field.id]: value }));
    // Once an error is showing, re-check as the person types.
    if (errors[field.id]) setErrors((e) => ({ ...e, [field.id]: checkField(field, value).error }));
  };

  async function submit(e) {
    e.preventDefault();
    if (preview) return;
    const result = checkAnswers(event.formFields, answers);
    const problems = { ...result.errors, ...(ticketId ? {} : { ticketId: "Choose a ticket category" }) };
    setErrors(problems);
    if (Object.keys(problems).length) return setMessage("Please fix the highlighted fields.");

    setBusy(true);
    setMessage("");
    try {
      const { registrationId } = await api.post(`/public/events/${event.slug}/register`, { ticketId, answers: result.values });
      navigate(`/registration/${registrationId}`, { state: { justRegistered: true } });
    } catch (err) {
      setErrors(err.fields);
      setMessage(err.message);
      setBusy(false);
      if (err.status === 409) onSoldOut?.(); // refresh seat counts
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5 rounded-xl border border-neutral-200 bg-white p-5 text-left text-neutral-900 shadow-lg">
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-neutral-700">
          Ticket category <span className="text-red-500">*</span>
        </legend>
        <div className="grid gap-2">
          {event.tickets.map((ticket) => {
            const left = ticket.remaining ?? ticket.quantity;
            const selected = ticketId === ticket._id;
            return (
              <label
                key={ticket._id}
                className={cx(
                  "flex items-center justify-between gap-3 rounded-lg border-2 p-3",
                  left === 0 ? "cursor-not-allowed opacity-50" : "cursor-pointer",
                  !selected && "border-neutral-200",
                )}
                style={selected ? { borderColor: color } : undefined}
              >
                <span className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="ticket"
                    className="size-4"
                    style={{ accentColor: color }}
                    disabled={left === 0}
                    checked={selected}
                    onChange={() => {
                      setTicketId(ticket._id);
                      setErrors((x) => ({ ...x, ticketId: null }));
                    }}
                  />
                  <span>
                    <span className="block text-sm font-semibold">{ticket.name}</span>
                    {ticket.description && <span className="block text-xs text-neutral-500">{ticket.description}</span>}
                  </span>
                </span>
                <span className="text-xs font-medium whitespace-nowrap text-neutral-500">{left === 0 ? "Sold out" : `${left} left`}</span>
              </label>
            );
          })}
        </div>
        {errors.ticketId && <p className="mt-1 text-xs font-medium text-red-600">{errors.ticketId}</p>}
      </fieldset>

      {event.formFields.map((field) => (
        <Control
          key={field.id}
          field={field}
          value={answers[field.id]}
          error={errors[field.id]}
          onChange={(value) => setAnswer(field, value)}
          onBlur={() => answers[field.id] && setErrors((x) => ({ ...x, [field.id]: checkField(field, answers[field.id]).error }))}
        />
      ))}

      {message && <Alert>{message}</Alert>}
      <Button type="submit" size="lg" loading={busy} disabled={preview} className="w-full" style={{ background: color, color: readableOn(color) }}>
        {preview ? "Register (disabled in preview)" : "Register for free"}
      </Button>
    </form>
  );
}
