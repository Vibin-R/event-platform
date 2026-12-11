/** Screens a visitor sees: the event page, preview and ticket confirmation. */
import { ArrowLeft, CalendarDays, CheckCircle2, Download, MapPin, SearchX } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { EventPage } from "../components/EventPage.jsx";
import { Alert, Button, EmptyState, ErrorState, Spinner } from "../components/ui.jsx";
import { formatDateTime } from "../lib/format.js";
import { useApi, useTitle } from "../lib/hooks.js";

function NotFound({ error, retry, what }) {
  if (error?.status !== 404) return <ErrorState error={error} onRetry={retry} />;
  return (
    <div className="py-20">
      <EmptyState icon={SearchX} title={`${what} not found`} action={<Button to="/">Go to EventHub</Button>}>
        The link may be wrong, or it is no longer available.
      </EmptyState>
    </div>
  );
}

export function PublicEvent() {
  const { slug } = useParams();
  const { data, error, loading, reload } = useApi(`/public/events/${encodeURIComponent(slug)}`);
  useTitle(data?.event.name);

  if (loading) return <Spinner label="Loading event…" />;
  if (!data) return <NotFound error={error} retry={reload} what="Event" />;
  return (
    <div className="min-h-screen">
      <EventPage event={data.event} onRefresh={reload} />
    </div>
  );
}

export function Preview() {
  const { eventId } = useParams();
  const { data, error, loading, reload } = useApi(`/events/${eventId}`);
  useTitle("Preview");

  if (loading) return <Spinner />;
  if (!data) return <ErrorState error={error} onRetry={reload} />;
  const event = { ...data.event, registration: { open: true } };

  return (
    <div className="min-h-screen">
      <div className="flex items-center justify-between gap-3 bg-neutral-900 px-4 py-2 text-sm text-white">
        <Link to={`/events/${eventId}/edit/publish`} className="flex items-center gap-1 font-medium">
          <ArrowLeft className="size-4" /> Back to editor
        </Link>
        <span className="text-neutral-300">Preview — registration is disabled</span>
      </div>
      <EventPage event={event} preview />
    </div>
  );
}

/** Draws the ticket onto a canvas and downloads it as a PNG. */
async function downloadTicket({ registration, event, qrCode }) {
  const canvas = Object.assign(document.createElement("canvas"), { width: 600, height: 860 });
  const g = canvas.getContext("2d");
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 600, 860);
  g.fillStyle = event.primaryColor;
  g.fillRect(0, 0, 600, 150);

  g.textAlign = "center";
  g.fillStyle = "#ffffff";
  g.font = "bold 34px sans-serif";
  g.fillText(event.name, 300, 75, 540);
  g.font = "20px sans-serif";
  g.fillText(formatDateTime(event.startsAt), 300, 115, 540);

  const qr = new Image();
  qr.src = qrCode;
  await qr.decode();
  g.drawImage(qr, 140, 190, 320, 320);

  g.fillStyle = "#111827";
  g.font = "bold 28px monospace";
  g.fillText(registration.registrationId, 300, 560);
  g.font = "bold 30px sans-serif";
  g.fillText(registration.name, 300, 640, 540);
  g.font = "22px sans-serif";
  g.fillStyle = "#4b5563";
  g.fillText(`${registration.ticketName} ticket`, 300, 685, 540);
  g.fillText(event.mode === "online" ? "Online event" : event.venue, 300, 740, 540);

  const link = Object.assign(document.createElement("a"), {
    href: canvas.toDataURL("image/png"),
    download: `ticket-${registration.registrationId}.png`,
  });
  link.click();
}

export function Confirmation() {
  const { registrationId } = useParams();
  const justRegistered = useLocation().state?.justRegistered;
  const { data, error, loading, reload } = useApi(`/public/registrations/${encodeURIComponent(registrationId)}`);
  useTitle("Your ticket");

  if (loading) return <Spinner label="Loading your ticket…" />;
  if (!data) return <NotFound error={error} retry={reload} what="Registration" />;
  const { registration, event, qrCode } = data;

  return (
    <div className="flex min-h-screen flex-col items-center bg-neutral-100 px-4 py-10">
      {justRegistered && (
        <div className="mb-6 text-center">
          <CheckCircle2 className="mx-auto size-12 text-emerald-600" />
          <h1 className="mt-2 text-2xl font-bold">You're registered!</h1>
          <p className="text-neutral-600">A confirmation email is on its way to {registration.email}.</p>
        </div>
      )}
      <article className="card w-full max-w-sm overflow-hidden text-center">
        <div className="px-5 py-5 text-white" style={{ background: event.primaryColor }}>
          <h2 className="text-xl font-bold">{event.name}</h2>
          <p className="mt-1 flex items-center justify-center gap-1.5 text-sm opacity-90">
            <CalendarDays className="size-4" /> {formatDateTime(event.startsAt)}
          </p>
        </div>
        <div className="space-y-2 p-5">
          {event.status === "cancelled" && <Alert>This event has been cancelled.</Alert>}
          <img src={qrCode} alt="Ticket QR code" className="mx-auto size-52" />
          <p className="font-mono text-lg font-bold">{registration.registrationId}</p>
          <p className="text-lg font-semibold">{registration.name}</p>
          <p className="text-sm text-neutral-500">{registration.ticketName} ticket</p>
          {event.mode === "online" ? (
            event.onlineLink && (
              <a href={event.onlineLink} target="_blank" rel="noopener noreferrer" className="text-sm font-medium break-all text-brand-600 underline">
                {event.onlineLink}
              </a>
            )
          ) : (
            <p className="flex items-center justify-center gap-1.5 text-sm text-neutral-500">
              <MapPin className="size-4" /> {event.venue}
            </p>
          )}
        </div>
      </article>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Button icon={Download} onClick={() => downloadTicket(data)}>
          Download ticket
        </Button>
        <Button variant="secondary" to={`/event/${event.slug}`}>
          Back to event page
        </Button>
      </div>
    </div>
  );
}
