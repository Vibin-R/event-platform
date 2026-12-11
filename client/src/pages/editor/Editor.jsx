/** Step-by-step event creation: Details → Page → Form → Tickets → Publish. */
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { ErrorState, Spinner, cx, useFeedback } from "../../components/ui.jsx";
import { api } from "../../lib/api.js";
import { useApi, useTitle } from "../../lib/hooks.js";
import { DetailsStep } from "./DetailsStep.jsx";
import { FormStep } from "./FormStep.jsx";
import { PageStep } from "./PageStep.jsx";
import { PublishStep } from "./PublishStep.jsx";
import { useSave } from "./SaveBar.jsx";
import { TicketsStep } from "./TicketsStep.jsx";

const STEPS = [
  ["details", "Details"],
  ["page", "Landing page"],
  ["form", "Form"],
  ["tickets", "Tickets"],
  ["publish", "Publish"],
];

function Stepper({ eventId, current }) {
  const currentIndex = STEPS.findIndex(([key]) => key === current);
  return (
    <nav aria-label="Steps" className="mb-6 overflow-x-auto">
      <ol className="flex min-w-max gap-2">
        {STEPS.map(([key, label], i) => {
          const active = key === current;
          const content = (
            <span
              className={cx(
                "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium",
                active ? "border-brand-600 bg-brand-600 text-white" : "border-neutral-200 bg-white text-neutral-600",
                !eventId && !active && "opacity-50",
              )}
            >
              <span className={cx("flex size-5 items-center justify-center rounded-full text-xs", active ? "bg-white/20" : i < currentIndex ? "bg-brand-100 text-brand-700" : "bg-neutral-100")}>
                {i + 1}
              </span>
              {label}
            </span>
          );
          return (
            <li key={key} aria-current={active ? "step" : undefined}>
              {eventId ? <Link to={`/events/${eventId}/edit/${key}`}>{content}</Link> : content}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function NewEvent() {
  useTitle("New event");
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState({});

  async function create(body) {
    setSaving(true);
    setError("");
    try {
      const { event } = await api.post("/events", body);
      toast("Event created. Now design its page.");
      navigate(`/events/${event._id}/edit/page`);
    } catch (err) {
      setError(err.message);
      setFields(err.fields);
      setSaving(false);
    }
  }

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Create a new event</h1>
      <Stepper current="details" />
      <DetailsStep controller={{ save: create, saving, error, setError, fields, setFields }} />
    </>
  );
}

function EditDetails({ event, onSaved, onContinue }) {
  const controller = useSave(`/events/${event._id}/details`, onSaved);
  return <DetailsStep event={event} controller={controller} onContinue={onContinue} />;
}

const COMPONENTS = { details: EditDetails, page: PageStep, form: FormStep, tickets: TicketsStep, publish: PublishStep };

export function EditEvent() {
  const { eventId, step } = useParams();
  const navigate = useNavigate();
  const { data, error, loading, reload, setData } = useApi(`/events/${eventId}`);
  useTitle(data ? `Edit ${data.event.name}` : "Edit event");

  const Step = COMPONENTS[step];
  if (!Step) return <Navigate to={`/events/${eventId}/edit/details`} replace />;
  if (loading) return <Spinner />;
  if (!data) return <ErrorState error={error} onRetry={reload} />;

  const index = STEPS.findIndex(([key]) => key === step);
  const go = (offset) => () => {
    navigate(`/events/${eventId}/edit/${STEPS[index + offset][0]}`);
    window.scrollTo(0, 0);
  };

  return (
    <>
      <Link to={`/events/${eventId}`} className="mb-2 inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-900">
        <ArrowLeft className="size-4" /> Back to event
      </Link>
      <h1 className="mb-4 text-2xl font-bold">{data.event.name}</h1>
      <Stepper eventId={eventId} current={step} />
      <Step
        key={`${eventId}-${step}`}
        event={data.event}
        onSaved={(event) => setData({ event })}
        onContinue={index < STEPS.length - 1 ? go(1) : undefined}
        onBack={index > 0 ? go(-1) : undefined}
      />
    </>
  );
}
