/** Per-event dashboard: stats, actions and participants. */
import { ArrowLeft, Ban, Eye, LayoutTemplate, Lock, PenLine, Rocket, Ticket, Trash2, Undo2, Unlock, Users } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PublicLink } from "../../components/PublicLink.jsx";
import { Alert, Button, EmptyState, ErrorState, Spinner, StatCard, StatusBadge, useFeedback } from "../../components/ui.jsx";
import { api } from "../../lib/api.js";
import { formatDate, formatDateTime } from "../../lib/format.js";
import { useApi, useTitle } from "../../lib/hooks.js";
import { Participants } from "./Participants.jsx";

/** Registrations per day, for the last 30 days that have any history. Empty days show as gaps. */
function Chart({ data }) {
  if (!data.length) return <EmptyState title="No data yet">The chart fills in as people register.</EmptyState>;
  const counts = new Map(data.map((d) => [d.date, d.count]));
  const days = [];
  const last = new Date(`${data.at(-1).date}T00:00:00Z`);
  const first = new Date(`${data[0].date}T00:00:00Z`);
  const span = Math.min(30, Math.max(7, (last - first) / 86_400_000 + 1));
  for (let i = span - 1; i >= 0; i--) {
    const date = new Date(last - i * 86_400_000).toISOString().slice(0, 10);
    days.push({ date, count: counts.get(date) || 0 });
  }
  const max = Math.max(...days.map((d) => d.count));

  return (
    <div>
      <div className="flex h-40 items-end gap-1" role="img" aria-label={`Registrations per day, peak ${max}`}>
        {days.map((d) => (
          <div key={d.date} className="group flex h-full flex-1 flex-col justify-end text-center" title={`${formatDate(d.date)}: ${d.count}`}>
            <span className="text-xs text-neutral-500">{d.count || ""}</span>
            <div className="rounded-t bg-brand-500 group-hover:bg-brand-700" style={{ height: `${(d.count / max) * 85}%`, minHeight: 2 }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-neutral-500">
        <span>{formatDate(days[0].date)}</span>
        <span>{formatDate(days.at(-1).date)}</span>
      </div>
    </div>
  );
}

export function ManageEvent() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { toast, confirm } = useFeedback();
  const eventQuery = useApi(`/events/${eventId}`);
  const statsQuery = useApi(`/events/${eventId}/stats`);
  const [busy, setBusy] = useState("");
  const event = eventQuery.data?.event;
  useTitle(event?.name);

  if (eventQuery.loading || statsQuery.loading) return <Spinner />;
  if (!event || !statsQuery.data) return <ErrorState error={eventQuery.error || statsQuery.error} onRetry={eventQuery.reload} />;
  const stats = statsQuery.data;
  const over = new Date(event.endsAt) < new Date();

  async function act(action, successMessage, question) {
    if (question && !(await confirm(question))) return;
    setBusy(action);
    try {
      eventQuery.setData(await api.post(`/events/${eventId}/actions/${action}`));
      toast(successMessage);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy("");
    }
  }

  async function remove() {
    const ok = await confirm({
      title: "Delete this event?",
      message: `"${event.name}" and its ${stats.total} registrations will be permanently deleted.`,
      action: "Delete event",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/events/${eventId}`);
      toast("Event deleted");
      navigate("/events");
    } catch (err) {
      toast(err.message, "error");
    }
  }

  const cancelled = event.status === "cancelled";

  return (
    <div className="space-y-6">
      <div>
        <Link to="/events" className="mb-2 inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-900">
          <ArrowLeft className="size-4" /> All events
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">{event.name}</h1>
          <StatusBadge event={event} />
        </div>
        <p className="text-sm text-neutral-500">
          {formatDateTime(event.startsAt)} · {event.mode === "online" ? "Online" : event.venue}
        </p>
      </div>

      {event.takenDown && <Alert>The platform admin took this event down. {event.takedownReason}</Alert>}

      <div className="card space-y-3 p-4">
        {event.status === "published" && !event.takenDown ? (
          <PublicLink slug={event.slug} />
        ) : (
          <Alert tone="warning">
            {cancelled ? "This event is cancelled." : "This event is not public yet. Publish it to get a shareable link."}
          </Alert>
        )}
        <div className="flex flex-wrap gap-2">
          {event.status === "draft" && !over && (
            <Button size="sm" icon={Rocket} loading={busy === "publish"} onClick={() => act("publish", "Event published")}>
              Publish
            </Button>
          )}
          {event.status === "published" && (
            <Button size="sm" variant="secondary" icon={Undo2} loading={busy === "unpublish"} onClick={() => act("unpublish", "Event unpublished")}>
              Unpublish
            </Button>
          )}
          {!cancelled &&
            (event.registrationClosed ? (
              <Button size="sm" variant="secondary" icon={Unlock} onClick={() => act("open-registrations", "Registrations reopened")}>
                Reopen registrations
              </Button>
            ) : (
              <Button size="sm" variant="secondary" icon={Lock} onClick={() => act("close-registrations", "Registrations closed")}>
                Close registrations
              </Button>
            ))}
          <Button size="sm" variant="secondary" icon={PenLine} to={`/events/${eventId}/edit/details`}>
            Edit details
          </Button>
          <Button size="sm" variant="secondary" icon={LayoutTemplate} to={`/events/${eventId}/edit/page`}>
            Edit page
          </Button>
          <Button size="sm" variant="secondary" icon={Ticket} to={`/events/${eventId}/edit/tickets`}>
            Edit tickets
          </Button>
          <Button size="sm" variant="secondary" icon={Eye} to={`/events/${eventId}/preview`}>
            Preview
          </Button>
          {!cancelled && (
            <Button
              size="sm"
              variant="ghost"
              icon={Ban}
              className="ml-auto"
              onClick={() =>
                act("cancel", "Event cancelled", {
                  title: "Cancel this event?",
                  message: "Registration stops and the public page shows that the event is cancelled. This cannot be undone.",
                  action: "Cancel event",
                  danger: true,
                })
              }
            >
              Cancel event
            </Button>
          )}
          <Button size="sm" variant="ghost" icon={Trash2} className="text-red-600" onClick={remove}>
            Delete
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Users} label="Registrations" value={stats.total} sub={`of ${stats.maxRegistrations} maximum`} />
        <StatCard icon={Ticket} label="Seats remaining" value={stats.seatsRemaining} />
        <StatCard icon={Lock} label="Registration" value={event.registration.open ? "Open" : "Closed"} sub={event.registration.message} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">By ticket category</h2>
          <ul className="space-y-4">
            {stats.tickets.map((t) => (
              <li key={t._id}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-medium">{t.name}</span>
                  <span className="text-neutral-500">
                    {t.sold} / {t.quantity} · {t.remaining} left
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-neutral-100">
                  <div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.min(100, (t.sold / t.quantity) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">Registrations over time</h2>
          <Chart data={stats.overTime} />
        </section>
      </div>

      <Participants event={event} />
    </div>
  );
}
