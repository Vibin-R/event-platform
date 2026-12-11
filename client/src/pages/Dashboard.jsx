import { CalendarCheck, CalendarPlus, CalendarRange, Users } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { EventCard } from "../components/EventCard.jsx";
import { Badge, Button, EmptyState, ErrorState, Spinner, StatCard, Tabs } from "../components/ui.jsx";
import { useAuth } from "../lib/auth.jsx";
import { formatDateTime } from "../lib/format.js";
import { useApi, useTitle } from "../lib/hooks.js";

export function Dashboard() {
  useTitle("Dashboard");
  const { organization } = useAuth();
  const { data, error, loading, reload } = useApi("/dashboard");
  const [tab, setTab] = useState("upcoming");

  if (loading) return <Spinner />;
  if (!data) return <ErrorState error={error} onRetry={reload} />;
  const events = data[tab];

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-2xl font-semibold">Welcome, {organization.name}</h1>
        <p className="text-sm text-neutral-500">Here is how your events are doing.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard icon={CalendarRange} label="Total events" value={data.stats.totalEvents} />
        <StatCard icon={CalendarCheck} label="Active events" value={data.stats.activeEvents} sub="Published and not over" />
        <StatCard icon={Users} label="Total registrations" value={data.stats.totalRegistrations} />
      </div>

      <section className="space-y-4">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            ["upcoming", "Upcoming events", data.upcoming.length],
            ["past", "Past events", data.past.length],
          ]}
        />
        {events.length ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {events.map((e) => (
              <EventCard key={e._id} event={e} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={CalendarPlus}
            title={tab === "upcoming" ? "No upcoming events" : "No past events"}
            action={tab === "upcoming" && <Button to="/events/new">Create an event</Button>}
          >
            {tab === "upcoming" ? "Create one and share its page in a few minutes." : "Events appear here once they are over."}
          </EmptyState>
        )}
      </section>

      <section className="card">
        <h2 className="border-b border-neutral-100 px-4 py-3 font-medium">Recent registrations</h2>
        {data.recent.length ? (
          <ul className="divide-y divide-neutral-100">
            {data.recent.map((r) => (
              <li key={r.registrationId} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                <span className="flex size-8 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
                  {r.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{r.name}</p>
                  <p className="truncate text-neutral-500">{r.email}</p>
                </div>
                <Badge color="blue">{r.ticketName}</Badge>
                <div className="text-right">
                  {r.event && (
                    <Link to={`/events/${r.event._id}`} className="font-medium text-brand-600 hover:underline">
                      {r.event.name}
                    </Link>
                  )}
                  <p className="text-neutral-500">{formatDateTime(r.createdAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No registrations yet">Publish an event and share its link.</EmptyState>
        )}
      </section>
    </div>
  );
}
