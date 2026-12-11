import { CheckCircle2, Circle, Eye, Rocket } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { PublicLink } from "../../components/PublicLink.jsx";
import { Alert, Button, useFeedback } from "../../components/ui.jsx";
import { api } from "../../lib/api.js";
import { formatDateTime } from "../../lib/format.js";

export function PublishStep({ event, onSaved, onBack }) {
  const { toast } = useFeedback();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const live = event.status === "published";

  async function publish() {
    setBusy(true);
    setError("");
    try {
      onSaved((await api.post(`/events/${event._id}/actions/publish`)).event);
      toast("Your event is live!");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const seats = event.tickets.reduce((n, t) => n + t.quantity, 0);
  const checks = [
    ["details", "Event details", `${formatDateTime(event.startsAt)} · ${event.mode === "online" ? "Online" : event.venue}`, true],
    ["page", "Landing page", `${event.page.sections.length} sections, "${event.page.template}" template`, event.page.sections.length > 0],
    ["form", "Registration form", `${event.formFields.length} fields`, true],
    ["tickets", "Tickets", `${event.tickets.length} categories, ${Math.min(seats, event.maxRegistrations)} seats`, event.tickets.length > 0],
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <section className="card divide-y divide-neutral-100">
        {checks.map(([step, title, summary, done]) => (
          <div key={step} className="flex items-center gap-3 p-4">
            {done ? <CheckCircle2 className="size-5 text-emerald-600" /> : <Circle className="size-5 text-neutral-300" />}
            <div className="min-w-0 flex-1">
              <p className="font-medium">{title}</p>
              <p className="truncate text-sm text-neutral-500">{summary}</p>
            </div>
            <Link to={`/events/${event._id}/edit/${step}`} className="text-sm font-medium text-brand-600">
              Edit
            </Link>
          </div>
        ))}
      </section>

      {live ? (
        <section className="card space-y-3 p-5">
          <Alert tone="success">Your event is published. Share this link:</Alert>
          <PublicLink slug={event.slug} />
          <div className="flex justify-end">
            <Button to={`/events/${event._id}`}>Manage event</Button>
          </div>
        </section>
      ) : (
        <>
          {error && <Alert>{error}</Alert>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={onBack} className="mr-auto">
              Back
            </Button>
            <Button variant="secondary" icon={Eye} to={`/events/${event._id}/preview`}>
              Preview page
            </Button>
            <Button icon={Rocket} loading={busy} onClick={publish}>
              Publish event
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
