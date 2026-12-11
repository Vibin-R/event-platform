import { CalendarPlus, Plus, Search } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { EventCard } from "../components/EventCard.jsx";
import { Button, CategoryTag, EmptyState, ErrorState, ProgressBar, Spinner, StatusBadge, Tabs, percentOf } from "../components/ui.jsx";
import { formatDate } from "../lib/format.js";
import { useApi, useTitle } from "../lib/hooks.js";

const isOver = (e) => e.status === "cancelled" || new Date(e.endsAt) < new Date();

const COLUMNS = [
  { title: "✏️ Draft", match: (e) => e.status === "draft" && !isOver(e) },
  { title: "🚀 Published", match: (e) => e.status === "published" && !isOver(e) },
  { title: "✅ Ended", match: isOver },
];

function Board({ events }) {
  return (
    <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-3">
      {COLUMNS.map((column) => {
        const items = events.filter(column.match);
        return (
          <section key={column.title} className="min-w-0 space-y-2.5 rounded-xl border border-neutral-200/80 bg-surface p-2.5">
            <h2 className="flex items-center gap-2 px-1 pt-1 font-medium">
              {column.title}
              <span className="rounded-md bg-neutral-200/70 px-1.5 text-xs text-neutral-600">{items.length}</span>
            </h2>
            {items.map((e) => (
              <EventCard key={e._id} event={e} showStatus={e.takenDown || e.registrationClosed || e.status === "cancelled"} />
            ))}
            {!items.length && <p className="rounded-lg border border-dashed border-neutral-300 p-4 text-center text-sm text-neutral-400">Nothing here</p>}
            <Link to="/events/new" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-neutral-700 hover:bg-neutral-200/60">
              <Plus className="size-4" /> Add event
            </Link>
          </section>
        );
      })}
    </div>
  );
}

function List({ events }) {
  return (
    <ul className="divide-y divide-neutral-100">
      {events.map((e) => (
        <li key={e._id}>
          <Link to={`/events/${e._id}`} className="grid grid-cols-1 items-center gap-2 px-2 py-3 hover:bg-surface sm:grid-cols-[1fr_auto] xl:grid-cols-[1fr_7rem_7rem_9rem_10rem]">
            <span className="truncate font-medium">{e.name}</span>
            <span>
              <CategoryTag category={e.category} />
            </span>
            <span className="text-sm text-neutral-500">{formatDate(e.startsAt)}</span>
            <span>
              <StatusBadge event={e} />
            </span>
            <span className="flex items-center gap-2 text-xs text-neutral-500">
              <ProgressBar percent={percentOf(e.registeredCount, e.maxRegistrations)} />
              {e.registeredCount}/{e.maxRegistrations}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Events() {
  useTitle("My events");
  const { data, error, loading, reload } = useApi("/events");
  const [search, setSearch] = useState("");
  const [view, setView] = useState("board");

  if (loading) return <Spinner />;
  if (!data) return <ErrorState error={error} onRetry={reload} />;
  const events = data.events.filter((e) => e.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">My events</h1>
        <div className="relative w-full sm:w-72">
          <Search className="absolute top-2.5 left-3 size-4 text-neutral-400" />
          <input className="input pl-9" placeholder="Search events" aria-label="Search events" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>
      <Tabs
        value={view}
        onChange={setView}
        tabs={[
          ["board", "Board"],
          ["list", "List"],
        ]}
      />
      {!events.length ? (
        <EmptyState
          icon={CalendarPlus}
          title={search ? "No events match your search" : "You have no events yet"}
          action={!search && <Button to="/events/new">Create your first event</Button>}
        />
      ) : view === "board" ? (
        <Board events={events} />
      ) : (
        <List events={events} />
      )}
    </div>
  );
}
