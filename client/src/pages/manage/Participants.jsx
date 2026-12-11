import { CalendarDays, ClipboardList, Download, Hash, Search, Ticket, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Alert, Badge, Button, Drawer, EmptyState, Spinner } from "../../components/ui.jsx";
import { formatDateTime } from "../../lib/format.js";
import { useApi } from "../../lib/hooks.js";

function Property({ icon: Icon, label, children }) {
  return (
    <div className="grid grid-cols-[10rem_1fr] items-center gap-3">
      <dt className="flex items-center gap-2 text-neutral-500">
        <Icon className="size-4" /> {label}
      </dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

/** One participant's full details, in a side panel. */
function Details({ item, onClose }) {
  const answer = (a) => (Array.isArray(a.value) ? a.value.join(", ") : a.value) || "—";
  // The long-text answers get their own boxes; the rest are listed.
  const long = item.answers.filter((a) => a.type === "textarea" && a.value);
  const short = item.answers.filter((a) => a.type !== "textarea");

  return (
    <Drawer label={`Details for ${item.name}`} onClose={onClose}>
      <h2 className="text-2xl font-semibold break-words">{item.name}</h2>
      <dl className="mt-5 space-y-4 text-sm">
        <Property icon={Ticket} label="Ticket">
          <Badge color="pink">{item.ticketName}</Badge>
        </Property>
        <Property icon={Hash} label="Registration ID">
          <span className="font-mono">{item.registrationId}</span>
        </Property>
        <Property icon={CalendarDays} label="Registered">
          {formatDateTime(item.createdAt)}
        </Property>
      </dl>

      <h3 className="mt-7 mb-3 flex items-center gap-2 border-b border-neutral-200 pb-2 text-sm font-medium text-brand-600">
        <ClipboardList className="size-4" /> Form answers
      </h3>
      <dl className="divide-y divide-neutral-100 text-sm">
        {short.map((a) => (
          <div key={a.fieldId} className="grid grid-cols-[10rem_1fr] gap-3 py-3">
            <dt className="text-neutral-500">{a.label}</dt>
            <dd className="min-w-0 break-words">{answer(a)}</dd>
          </div>
        ))}
      </dl>
      {long.map((a) => (
        <div key={a.fieldId} className="mt-3">
          <p className="mb-1 text-sm text-neutral-500">{a.label}</p>
          <p className="rounded-xl bg-surface p-4 text-sm break-words whitespace-pre-line">{a.value}</p>
        </div>
      ))}
    </Drawer>
  );
}

export function Participants({ event }) {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [ticket, setTicket] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  // Wait until typing pauses before searching.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const filters = new URLSearchParams();
  if (debounced) filters.set("search", debounced);
  if (ticket) filters.set("ticket", ticket);
  if (from) filters.set("from", new Date(`${from}T00:00:00`).toISOString());
  if (to) filters.set("to", new Date(`${to}T23:59:59.999`).toISOString());
  const query = filters.toString();

  const { data, error, loading } = useApi(`/events/${event._id}/registrations?${query}&page=${page}`);
  const filtered = Boolean(query);
  const onFilter = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  return (
    <section className="card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 p-4">
        <h2 className="font-semibold">Participants {data && <span className="text-neutral-400">({data.total})</span>}</h2>
        {/* A normal link: the browser downloads the file and sends the session cookie. */}
        <a
          href={`/api/events/${event._id}/registrations/export?${query}`}
          className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium shadow-sm hover:bg-neutral-50"
          download
        >
          <Download className="size-4" /> Export CSV{filtered ? " (filtered)" : ""}
        </a>
      </div>
      <div className="grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_12rem_10rem_10rem]">
        <div className="relative">
          <Search className="absolute top-2.5 left-3 size-4 text-neutral-400" />
          <input className="input pl-9" placeholder="Search name, email or phone" aria-label="Search participants" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input" aria-label="Filter by ticket category" value={ticket} onChange={onFilter(setTicket)}>
          <option value="">All categories</option>
          {event.tickets.map((t) => (
            <option key={t._id} value={t._id}>
              {t.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-xs text-neutral-500">
          From <input type="date" className="input" value={from} onChange={onFilter(setFrom)} />
        </label>
        <label className="flex items-center gap-2 text-xs text-neutral-500">
          To <input type="date" className="input" value={to} onChange={onFilter(setTo)} />
        </label>
      </div>

      {error && <Alert className="m-4">{error.message}</Alert>}
      {loading ? (
        <Spinner />
      ) : !data?.items.length ? (
        <EmptyState icon={Users} title={filtered ? "No participants match these filters" : "No registrations yet"}>
          {filtered ? "Try a different search or date range." : "Share your event link to get sign-ups."}
        </EmptyState>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-y border-neutral-100 bg-neutral-50 text-xs text-neutral-500 uppercase">
                <tr>
                  <th className="px-4 py-2">Name</th>
                  <th className="hidden px-4 py-2 sm:table-cell">Phone</th>
                  <th className="px-4 py-2">Ticket</th>
                  <th className="hidden px-4 py-2 md:table-cell">Registered</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {data.items.map((item) => (
                  <tr key={item.registrationId} className="hover:bg-neutral-50">
                    <td className="px-4 py-3">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-neutral-500">{item.email}</p>
                    </td>
                    <td className="hidden px-4 py-3 sm:table-cell">{item.phone || "—"}</td>
                    <td className="px-4 py-3">{item.ticketName}</td>
                    <td className="hidden px-4 py-3 text-neutral-500 md:table-cell">{formatDateTime(item.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="sm" onClick={() => setSelected(item)}>
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.pages > 1 && (
            <div className="flex items-center justify-end gap-3 border-t border-neutral-100 p-3 text-sm">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              Page {data.page} of {data.pages}
              <Button variant="secondary" size="sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </div>
          )}
        </>
      )}
      {selected && <Details item={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}
