import { CalendarDays, ClipboardList, ExternalLink, Home, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Plus, PlusCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import { api } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { formatDate, formatLongDate } from "../lib/format.js";
import { IconButton, Spinner, cx } from "./ui.jsx";

const EMOJI = { Conference: "🎤", Workshop: "🛠️", Hackathon: "🚀", Meetup: "🤝", Seminar: "📚", Cultural: "🎭", Sports: "🏅", Other: "📅" };

/** Four dots, one in the accent colour. */
export function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-xl font-semibold tracking-tight">
      <span className="grid grid-cols-2 gap-[3px]" aria-hidden="true">
        <span className="size-2 rounded-full bg-accent" />
        <span className="size-2 rounded-full bg-neutral-900" />
        <span className="size-2 rounded-full bg-neutral-900" />
        <span className="size-2 rounded-full bg-neutral-900" />
      </span>
      EventHub
    </span>
  );
}

const navClass = ({ isActive }) =>
  cx(
    "flex items-center gap-3 rounded-lg border px-3 py-2 text-sm font-medium",
    isActive ? "border-neutral-200 bg-neutral-200/60 text-neutral-900" : "border-transparent text-neutral-700 hover:bg-neutral-200/40",
  );

const linkClass = "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-200/40";

const Label = ({ children }) => <p className="px-3 text-xs font-medium tracking-wide text-neutral-400 uppercase">{children}</p>;

function Sidebar({ events }) {
  const { organization, logout } = useAuth();
  return (
    <div className="flex h-full flex-col gap-5 overflow-y-auto p-4">
      <Link to="/dashboard" className="px-2 pt-1">
        <Logo />
      </Link>

      <Link to="/events/new" className="flex items-center gap-3 rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm font-medium shadow-xs hover:bg-neutral-50">
        <PlusCircle className="size-4" /> Create
      </Link>

      <nav className="space-y-1">
        <Label>General</Label>
        <NavLink to="/dashboard" className={navClass}>
          <Home className="size-4" /> Home
        </NavLink>
        <NavLink to="/events" end className={navClass}>
          <ClipboardList className="size-4" /> My events
          <span className="ml-auto text-neutral-500">{events.length || ""}</span>
        </NavLink>
      </nav>

      <nav className="space-y-1 border-t border-neutral-200 pt-4">
        <div className="flex items-center justify-between pr-1">
          <Label>My workspace</Label>
          <Link to="/events/new" aria-label="Create event" className="rounded-md border border-neutral-200 p-0.5 text-neutral-500 hover:bg-neutral-100">
            <Plus className="size-3.5" />
          </Link>
        </div>
        {events.slice(0, 6).map((event) => (
          <NavLink key={event._id} to={`/events/${event._id}`} className={navClass}>
            <span aria-hidden="true">{EMOJI[event.category] ?? "📅"}</span>
            <span className="truncate">{event.name}</span>
          </NavLink>
        ))}
        {!events.length && <p className="px-3 text-sm text-neutral-400">No events yet</p>}
      </nav>

      <div className="mt-auto space-y-1 border-t border-neutral-200 pt-4">
        <div className="flex items-center gap-3 px-3 py-2">
          {organization.logoUrl ? (
            <img src={organization.logoUrl} alt="" className="size-8 rounded-full border border-neutral-200 object-cover" />
          ) : (
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
              {organization.name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{organization.name}</p>
            <p className="truncate text-xs text-neutral-500">{organization.email}</p>
          </div>
        </div>
        <Link to="/" className={linkClass}>
          <ExternalLink className="size-4" /> Website
        </Link>
        <button type="button" onClick={logout} className={linkClass}>
          <LogOut className="size-4" /> Log out
        </button>
      </div>
    </div>
  );
}

/** Sidebar shell for logged-in organizations. Redirects to login when there is no session. */
export function AppLayout() {
  const { organization, loading } = useAuth();
  const { pathname } = useLocation();
  const [events, setEvents] = useState([]);
  const [collapsed, setCollapsed] = useState(false); // desktop
  const [open, setOpen] = useState(false); // mobile

  // Refreshed on navigation, so new and deleted events show up in the sidebar.
  useEffect(() => {
    setOpen(false);
    if (organization) {
      api
        .get("/events")
        .then((data) => setEvents(data.events))
        .catch(() => {});
    }
  }, [pathname, organization]);

  if (loading) return <Spinner />;
  if (!organization) return <Navigate to="/login" replace state={{ from: pathname }} />;

  return (
    <div className="flex min-h-screen gap-3 p-2 sm:p-3">
      {!collapsed && (
        <aside className="sticky top-3 hidden h-[calc(100vh-1.5rem)] w-64 shrink-0 rounded-2xl border border-neutral-200/80 bg-surface lg:block">
          <Sidebar events={events} />
        </aside>
      )}

      {open && (
        <div className="fixed inset-0 z-40 bg-neutral-900/40 lg:hidden" onClick={() => setOpen(false)}>
          <aside className="h-full w-72 max-w-[85%] bg-surface shadow-xl" onClick={(e) => e.stopPropagation()}>
            <Sidebar events={events} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <header className="flex items-center gap-3 rounded-2xl border border-neutral-200/80 bg-surface px-3 py-2.5">
          <IconButton icon={Menu} label="Open menu" className="lg:hidden" onClick={() => setOpen(true)} />
          <IconButton
            icon={collapsed ? PanelLeftOpen : PanelLeftClose}
            label={collapsed ? "Show sidebar" : "Hide sidebar"}
            className="hidden lg:block"
            onClick={() => setCollapsed(!collapsed)}
          />
          <p className="flex items-center gap-2 text-sm font-medium">
            <CalendarDays className="size-4 text-neutral-500" />
            <span className="hidden sm:inline">{formatLongDate(new Date())}</span>
            <span className="sm:hidden">{formatDate(new Date())}</span>
          </p>
          <Link to="/events/new" className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-white hover:bg-brand-700">
            <Plus className="size-4" /> New event
          </Link>
        </header>
        <main className="flex-1 rounded-2xl border border-neutral-200/80 bg-white px-4 py-5">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
