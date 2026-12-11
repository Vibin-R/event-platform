import { CalendarDays, MapPin, Video } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDate } from "../lib/format.js";
import { CategoryTag, CountSquare, ProgressRing, StatusBadge, percentOf } from "./ui.jsx";

export function EventCard({ event, showStatus = true }) {
  const percent = percentOf(event.registeredCount, event.maxRegistrations);
  const Place = event.mode === "online" ? Video : MapPin;

  return (
    <Link to={`/events/${event._id}`} className="card group flex min-w-0 flex-col gap-2.5 p-3.5 transition hover:border-brand-200 hover:shadow-md">
      <div className="flex items-center gap-2">
        <CountSquare value={event.registeredCount} percent={percent} title={`${event.registeredCount} registered`} />
        <CategoryTag category={event.category} />
        {showStatus && (
          <span className="ml-auto">
            <StatusBadge event={event} />
          </span>
        )}
      </div>
      <div className="min-w-0">
        <h3 className="font-medium group-hover:text-brand-600">{event.name}</h3>
        <p className="truncate text-sm text-neutral-500">{event.description || "No description"}</p>
      </div>
      {event.bannerUrl && <img src={event.bannerUrl} alt="" className="h-32 w-full rounded-lg bg-surface object-cover" />}
      <p className="flex items-center gap-1.5 text-xs text-neutral-500">
        <Place className="size-3.5 shrink-0" />
        <span className="truncate">{event.mode === "online" ? "Online" : event.venue}</span>
      </p>
      <div className="mt-auto flex items-center justify-between border-t border-neutral-100 pt-2.5">
        <span className="flex items-center gap-1.5 text-xs text-neutral-500">
          <CalendarDays className="size-3.5" /> {formatDate(event.startsAt)}
        </span>
        <ProgressRing percent={percent} />
      </div>
    </Link>
  );
}
