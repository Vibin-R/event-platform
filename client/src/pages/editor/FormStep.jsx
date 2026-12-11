/** Registration form builder with a live preview of the resulting form. */
import { Plus } from "lucide-react";
import { useState } from "react";
import { FIELD_TYPES, TYPES_WITH_OPTIONS } from "../../../../shared/constants.js";
import { RegistrationForm } from "../../components/RegistrationForm.jsx";
import { SortableList } from "../../components/SortableList.jsx";
import { Button, Field, Input, Textarea } from "../../components/ui.jsx";
import { newId } from "../../lib/format.js";
import { useUnsavedWarning } from "../../lib/hooks.js";
import { SaveBar, useSave } from "./SaveBar.jsx";

const PRESETS = [
  { label: "Phone", type: "phone", key: "phone" },
  { label: "College / University", type: "text" },
  { label: "Course / Branch", type: "text" },
  { label: "Year of study", type: "dropdown", options: ["1st year", "2nd year", "3rd year", "4th year"] },
  { label: "Company", type: "text" },
  { label: "Designation", type: "text" },
  { label: "Age", type: "number", min: 1, max: 120 },
  { label: "Gender", type: "radio", options: ["Female", "Male", "Non-binary", "Prefer not to say"] },
  { label: "Address", type: "textarea" },
];

const isLocked = (field) => field.key === "name" || field.key === "email";
const numberOrNull = (v) => (v === "" ? null : Number(v));

function FieldEditor({ field, update }) {
  const hasRange = ["text", "textarea", "number"].includes(field.type);
  const unit = field.type === "number" ? "value" : "length";
  return (
    <>
      <Input label="Label" value={field.label} maxLength={100} onChange={(e) => update({ label: e.target.value })} />
      <Field label="Type" hint={isLocked(field) ? "Needed for confirmation emails, so it cannot change" : undefined}>
        {(a11y) => (
          <select
            className="input"
            {...a11y}
            disabled={isLocked(field)}
            value={field.type}
            onChange={(e) => update({ type: e.target.value, min: null, max: null, key: field.key === "phone" && e.target.value !== "phone" ? null : field.key })}
          >
            {FIELD_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        )}
      </Field>
      {TYPES_WITH_OPTIONS.includes(field.type) && (
        <Textarea label="Options" hint="One per line" value={field.options.join("\n")} onChange={(e) => update({ options: e.target.value.split("\n") })} />
      )}
      {!TYPES_WITH_OPTIONS.includes(field.type) && field.type !== "date" && (
        <Input label="Placeholder" value={field.placeholder || ""} onChange={(e) => update({ placeholder: e.target.value })} />
      )}
      {hasRange && (
        <div className="grid grid-cols-2 gap-2">
          <Input label={`Min ${unit}`} type="number" value={field.min ?? ""} onChange={(e) => update({ min: numberOrNull(e.target.value) })} />
          <Input label={`Max ${unit}`} type="number" value={field.max ?? ""} onChange={(e) => update({ max: numberOrNull(e.target.value) })} />
        </div>
      )}
      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" className="size-4 accent-brand-600" checked={field.required} disabled={isLocked(field)} onChange={(e) => update({ required: e.target.checked })} />
        Mandatory
      </label>
    </>
  );
}

/** Trim options and drop blank lines. */
const clean = (fields) =>
  fields.map((f) => ({
    ...f,
    options: TYPES_WITH_OPTIONS.includes(f.type) ? f.options.map((o) => o.trim()).filter(Boolean) : [],
  }));

export function FormStep({ event, onSaved, onContinue, onBack }) {
  const [fields, setFields] = useState(event.formFields);
  const [openId, setOpenId] = useState(null);
  const [dirty, setDirty] = useState(false);
  const controller = useSave(`/events/${event._id}/form`, onSaved);
  useUnsavedWarning(dirty);

  const change = (next) => {
    setFields(next);
    setDirty(true);
  };

  function add({ label, type, key = null, options = [], min = null, max = null }) {
    const field = { id: newId(), key, label, type, required: false, placeholder: "", options, min, max };
    change([...fields, field]);
    setOpenId(field.id);
  }

  function save(then) {
    const cleaned = clean(fields);
    const noLabel = cleaned.find((f) => !f.label.trim());
    const noOptions = cleaned.find((f) => TYPES_WITH_OPTIONS.includes(f.type) && f.options.length === 0);
    const broken = noLabel || noOptions;
    if (broken) {
      setOpenId(broken.id);
      return controller.setError(noLabel ? "Every field needs a label." : `Add at least one option to "${noOptions.label}".`);
    }
    controller.save({ fields: cleaned }, (saved) => {
      setFields(saved.formFields);
      setDirty(false);
      then?.();
    });
  }

  const available = PRESETS.filter((p) => !fields.some((f) => f.label === p.label || (p.key && f.key === p.key)));
  const previewFields = clean(fields);

  return (
    <div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <section className="card space-y-3 p-4">
            <h2 className="font-semibold">Form fields</h2>
            <SortableList
              items={fields}
              openId={openId}
              onToggle={setOpenId}
              onChange={change}
              canRemove={(f) => !isLocked(f)}
              renderTitle={(f) => (
                <>
                  {f.label || "Untitled field"}
                  {f.required && <span className="text-red-500"> *</span>}
                  <span className="ml-2 text-xs font-normal text-neutral-400">{FIELD_TYPES.find((t) => t.value === f.type)?.label}</span>
                </>
              )}
              renderBody={(field, update) => <FieldEditor field={field} update={update} />}
            />
          </section>
          <section className="card space-y-3 p-4">
            <h2 className="font-semibold">Add a field</h2>
            <div className="flex flex-wrap gap-2">
              {available.map((preset) => (
                <Button key={preset.label} variant="secondary" size="sm" icon={Plus} onClick={() => add(preset)}>
                  {preset.label}
                </Button>
              ))}
              <Button size="sm" icon={Plus} onClick={() => add({ label: "New question", type: "text" })}>
                Custom field
              </Button>
            </div>
          </section>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium text-neutral-500">What participants will see</p>
          <RegistrationForm key={previewFields.map((f) => f.id + f.type).join()} event={{ ...event, formFields: previewFields }} preview />
        </div>
      </div>
      <SaveBar saving={controller.saving} error={controller.error} dirty={dirty} onBack={onBack} onSave={() => save()} onContinue={() => save(onContinue)} />
    </div>
  );
}
