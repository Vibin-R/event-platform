import { useState } from "react";
import { Alert, Button, useFeedback } from "../../components/ui.jsx";
import { api } from "../../lib/api.js";

/** Saving logic shared by every editor step. */
export function useSave(url, onSaved) {
  const { toast } = useFeedback();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState({});

  async function save(body, then) {
    setSaving(true);
    setError("");
    setFields({});
    try {
      const { event } = await api.put(url, body);
      onSaved(event);
      toast("Saved");
      then?.(event);
    } catch (err) {
      setError(err.message);
      setFields(err.fields);
    } finally {
      setSaving(false);
    }
  }

  return { save, saving, error, setError, fields, setFields };
}

export function SaveBar({ saving, error, dirty, onSave, onContinue, onBack }) {
  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur">
      {error && <Alert className="mb-3">{error}</Alert>}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {onBack && (
          <Button variant="ghost" onClick={onBack} className="mr-auto">
            Back
          </Button>
        )}
        {dirty && <span className="text-xs text-amber-600">Unsaved changes</span>}
        <Button variant="secondary" onClick={onSave} loading={saving}>
          Save
        </Button>
        <Button onClick={onContinue} loading={saving}>
          Save & continue
        </Button>
      </div>
    </div>
  );
}
