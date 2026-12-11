import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Alert, Button, IconButton, Input } from "../../components/ui.jsx";
import { fromLocalInput, newId, toLocalInput } from "../../lib/format.js";
import { useUnsavedWarning } from "../../lib/hooks.js";
import { SaveBar, useSave } from "./SaveBar.jsx";

const toRows = (tickets) => tickets.map((t) => ({ ...t, rowId: t._id, quantity: String(t.quantity) }));

export function TicketsStep({ event, onSaved, onContinue, onBack }) {
  const [rows, setRows] = useState(() => toRows(event.tickets));
  const [limit, setLimit] = useState(String(event.maxRegistrations));
  const [start, setStart] = useState(toLocalInput(event.registrationStart));
  const [end, setEnd] = useState(toLocalInput(event.registrationEnd));
  const [dirty, setDirty] = useState(false);
  const controller = useSave(`/events/${event._id}/tickets`, onSaved);
  useUnsavedWarning(dirty);

  const edit = (setter) => (value) => {
    setter(value);
    setDirty(true);
  };
  const setRow = (rowId, patch) => edit(setRows)(rows.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r)));
  const totalSeats = rows.reduce((sum, r) => sum + (Number(r.quantity) || 0), 0);

  function save(then) {
    if (!rows.length) return controller.setError("Add at least one ticket category.");
    if (rows.some((r) => !r.name.trim())) return controller.setError("Every category needs a name.");
    if (rows.some((r) => !Number.isInteger(Number(r.quantity)) || Number(r.quantity) < 1))
      return controller.setError("Every category needs a quantity of 1 or more.");
    if (!Number.isInteger(Number(limit)) || Number(limit) < 1) return controller.setError("Set a registration limit of 1 or more.");
    if (start && end && new Date(end) <= new Date(start)) return controller.setError("Registration must end after it starts.");

    controller.save(
      {
        tickets: rows.map(({ _id, name, description, quantity }) => ({ _id, name, description, quantity: Number(quantity) })),
        maxRegistrations: Number(limit),
        registrationStart: fromLocalInput(start),
        registrationEnd: fromLocalInput(end),
      },
      (saved) => {
        setRows(toRows(saved.tickets));
        setDirty(false);
        then?.();
      },
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <section className="card space-y-3 p-5">
        <div>
          <h2 className="font-semibold">Ticket categories</h2>
          <p className="text-sm text-neutral-500">All tickets are free. Categories control who registers and how many.</p>
        </div>
        {rows.map((row) => (
          <div key={row.rowId} className="grid items-start gap-3 rounded-lg bg-neutral-50 p-3 sm:grid-cols-[1fr_1.5fr_7rem_auto]">
            <Input label="Name" placeholder="Student Pass" value={row.name} onChange={(e) => setRow(row.rowId, { name: e.target.value })} />
            <Input label="Description" placeholder="Optional" value={row.description} onChange={(e) => setRow(row.rowId, { description: e.target.value })} />
            <Input
              label="Quantity"
              type="number"
              min={Math.max(1, row.sold || 0)}
              value={row.quantity}
              hint={row.sold ? `${row.sold} taken` : undefined}
              onChange={(e) => setRow(row.rowId, { quantity: e.target.value })}
            />
            <IconButton
              icon={Trash2}
              label={row.sold ? "Cannot remove: has registrations" : "Remove category"}
              disabled={row.sold > 0 || rows.length === 1}
              className="sm:mt-7"
              onClick={() => edit(setRows)(rows.filter((r) => r.rowId !== row.rowId))}
            />
          </div>
        ))}
        <Button variant="secondary" size="sm" icon={Plus} onClick={() => edit(setRows)([...rows, { rowId: newId(), name: "", description: "", quantity: "50" }])}>
          Add category
        </Button>
      </section>

      <section className="card grid gap-4 p-5 sm:grid-cols-2">
        <Input
          label="Maximum registrations for the event"
          type="number"
          min={1}
          value={limit}
          onChange={(e) => edit(setLimit)(e.target.value)}
          hint={`Your categories add up to ${totalSeats} seats`}
          className="sm:col-span-2"
        />
        <Input label="Registration opens" type="datetime-local" value={start} onChange={(e) => edit(setStart)(e.target.value)} hint="Empty: as soon as published" />
        <Input label="Registration closes" type="datetime-local" value={end} onChange={(e) => edit(setEnd)(e.target.value)} hint="Empty: when the event ends" />
        {Number(limit) < totalSeats && (
          <Alert tone="info" className="sm:col-span-2">
            Registration will stop at {limit || 0} people, even if some categories still have seats.
          </Alert>
        )}
      </section>

      <SaveBar saving={controller.saving} error={controller.error} dirty={dirty} onBack={onBack} onSave={() => save()} onContinue={() => save(onContinue)} />
    </div>
  );
}
