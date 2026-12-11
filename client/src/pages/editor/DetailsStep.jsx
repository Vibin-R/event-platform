import { useState } from "react";
import { EVENT_CATEGORIES } from "../../../../shared/constants.js";
import { EMAIL_PATTERN } from "../../../../shared/formRules.js";
import { Alert, Button, Field, ImageUpload, Input, Textarea, cx } from "../../components/ui.jsx";
import { useAuth } from "../../lib/auth.jsx";
import { toInputParts } from "../../lib/format.js";
import { useUnsavedWarning } from "../../lib/hooks.js";
import { SaveBar } from "./SaveBar.jsx";

function initialValues(event, organization) {
  const start = toInputParts(event?.startsAt);
  const end = toInputParts(event?.endsAt);
  return {
    name: event?.name ?? "",
    description: event?.description ?? "",
    category: event?.category ?? "",
    date: start.date,
    startTime: start.time || "09:00",
    endDate: end.date !== start.date ? end.date : "",
    endTime: end.time || "17:00",
    mode: event?.mode ?? "offline",
    venue: event?.venue ?? "",
    onlineLink: event?.onlineLink ?? "",
    organizerName: event?.organizerName ?? organization.name,
    organizerDetails: event?.organizerDetails ?? organization.description,
    contactEmail: event?.contactEmail ?? organization.email,
    contactPhone: event?.contactPhone ?? organization.phone,
    bannerUrl: event?.bannerUrl ?? "",
    logoUrl: event?.logoUrl ?? "",
    videoUrl: event?.videoUrl ?? "",
  };
}

const at = (date, time) => (date && time ? new Date(`${date}T${time}`) : null);

function validate(v) {
  const errors = {};
  if (!v.name.trim()) errors.name = "Event name is required";
  if (!v.description.trim()) errors.description = "Description is required";
  if (!v.category) errors.category = "Choose a category";
  if (!v.date) errors.date = "Date is required";
  const start = at(v.date, v.startTime);
  const end = at(v.endDate || v.date, v.endTime);
  if (!v.startTime) errors.startTime = "Start time is required";
  if (!v.endTime) errors.endsAt = "End time is required";
  else if (start && end && end <= start) errors.endsAt = "Must be after the start";
  if (v.mode === "offline" && !v.venue.trim()) errors.venue = "Venue is required";
  if (!v.organizerName.trim()) errors.organizerName = "Organizer name is required";
  if (!EMAIL_PATTERN.test(v.contactEmail.trim())) errors.contactEmail = "Enter a valid email address";
  return errors;
}

function Group({ title, children }) {
  return (
    <section className="card p-5">
      <h2 className="mb-4 font-semibold">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

/** Used both to create an event and to edit its details. */
export function DetailsStep({ event, controller, onContinue }) {
  const { organization } = useAuth();
  const [values, setValues] = useState(() => initialValues(event, organization));
  const [dirty, setDirty] = useState(false);
  const { saving, error, fields, setFields, setError } = controller;
  useUnsavedWarning(dirty);

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setDirty(true);
  };
  const bind = (name) => ({ value: values[name], error: fields[name], onChange: (e) => set(name, e.target.value) });

  function submit(then) {
    const problems = validate(values);
    setFields(problems);
    if (Object.keys(problems).length) return setError("Please fix the highlighted fields.");
    const { date, startTime, endDate, endTime, ...rest } = values;
    controller.save(
      { ...rest, startsAt: at(date, startTime).toISOString(), endsAt: at(endDate || date, endTime).toISOString() },
      (saved) => {
        setDirty(false);
        then?.(saved);
      },
    );
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit(onContinue);
      }}
      className="mx-auto max-w-3xl space-y-4"
    >
      <Group title="Basic details">
        <Input label="Event name" required maxLength={120} placeholder="TechFest 2027" className="sm:col-span-2" {...bind("name")} />
        <Textarea label="Description" required placeholder="What is this event about?" className="sm:col-span-2" {...bind("description")} />
        <Field label="Category" required error={fields.category}>
          {(a11y) => (
            <select className="input" {...a11y} value={values.category} onChange={(e) => set("category", e.target.value)}>
              <option value="">Select…</option>
              {EVENT_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          )}
        </Field>
      </Group>

      <Group title="Date & time">
        <Input label="Date" type="date" required {...bind("date")} />
        <Input label="End date" type="date" min={values.date} hint="Only for multi-day events" {...bind("endDate")} />
        <Input label="Start time" type="time" required {...bind("startTime")} />
        <Input label="End time" type="time" required {...bind("endTime")} error={fields.endsAt} />
      </Group>

      <Group title="Location">
        <div className="flex gap-2 sm:col-span-2" role="radiogroup" aria-label="Event mode">
          {[
            ["offline", "In person"],
            ["online", "Online"],
          ].map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={values.mode === mode}
              onClick={() => set("mode", mode)}
              className={cx("rounded-lg border-2 px-4 py-2 text-sm font-medium", values.mode === mode ? "border-brand-600 bg-brand-50 text-brand-700" : "border-neutral-200")}
            >
              {label}
            </button>
          ))}
        </div>
        {values.mode === "offline" ? (
          <Input label="Venue / location" required className="sm:col-span-2" {...bind("venue")} />
        ) : (
          <Input label="Meeting link" type="url" placeholder="https://" className="sm:col-span-2" hint="Only shown to people who register" {...bind("onlineLink")} />
        )}
      </Group>

      <Group title="Organizer & contact">
        <Input label="Organizer name" required {...bind("organizerName")} />
        <Input label="Contact email" type="email" required {...bind("contactEmail")} />
        <Input label="Contact phone" type="tel" {...bind("contactPhone")} />
        <Textarea label="About the organizer" {...bind("organizerDetails")} />
      </Group>

      <Group title="Media">
        <div className="sm:col-span-2">
          <ImageUpload label="Event banner" wide value={values.bannerUrl} onChange={(url) => set("bannerUrl", url)} />
        </div>
        <ImageUpload label="Event logo" value={values.logoUrl} onChange={(url) => set("logoUrl", url)} />
        <Input label="Promo video link" type="url" placeholder="https://youtube.com/…" {...bind("videoUrl")} />
      </Group>

      {event ? (
        <SaveBar saving={saving} error={error} dirty={dirty} onSave={() => submit()} onContinue={() => submit(onContinue)} />
      ) : (
        <div className="space-y-3">
          {error && <Alert>{error}</Alert>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" to="/dashboard">
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create event & continue
            </Button>
          </div>
        </div>
      )}
    </form>
  );
}
