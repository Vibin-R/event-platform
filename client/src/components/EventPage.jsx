/**
 * The landing page, rendered from data. The public page, the preview and the live
 * builder all use this one component, so what the organizer sees is what visitors get.
 *
 * Layout uses container queries (@2xl:) instead of screen breakpoints, so the
 * narrow "mobile" preview inside the builder lays out like a real phone.
 */
import { CalendarDays, Check, Clock, ExternalLink, Mail, MapPin, Phone, Ticket, Video } from "lucide-react";
import { FONTS } from "../../../shared/constants.js";
import { formatLongDate, formatTime, readableOn } from "../lib/format.js";
import { RegistrationForm } from "./RegistrationForm.jsx";

function Meta({ event, centered }) {
  const Place = event.mode === "online" ? Video : MapPin;
  return (
    <ul className={`flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium ${centered ? "justify-center" : ""}`}>
      <li className="flex items-center gap-1.5">
        <CalendarDays className="size-4" /> {formatLongDate(event.startsAt)}
      </li>
      <li className="flex items-center gap-1.5">
        <Clock className="size-4" /> {formatTime(event.startsAt)} – {formatTime(event.endsAt)}
      </li>
      <li className="flex items-center gap-1.5">
        <Place className="size-4" /> {event.mode === "online" ? "Online event" : event.venue}
      </li>
    </ul>
  );
}

function CallToAction({ theme, radius }) {
  return (
    <a
      href="#register"
      onClick={(e) => {
        e.preventDefault();
        e.currentTarget.closest("[data-event-page]").querySelector("#register").scrollIntoView({ behavior: "smooth" });
      }}
      className={`inline-block px-6 py-3 font-semibold shadow-lg transition hover:brightness-110 ${radius}`}
      style={{ background: theme.primaryColor, color: readableOn(theme.primaryColor) }}
    >
      Register now
    </a>
  );
}

function Hero({ event, radius }) {
  const { page } = event;
  const { theme } = page;
  const title = page.headline || event.name;
  const logo = event.logoUrl && <img src={event.logoUrl} alt="" className={`size-16 bg-white object-contain p-1 shadow ${radius}`} />;
  const category = <p className="text-xs font-semibold tracking-widest uppercase opacity-80">{event.category}</p>;
  const subtitle = page.subheadline && <p className="max-w-2xl text-lg opacity-90">{page.subheadline}</p>;

  if (page.template === "split") {
    return (
      <header className="mx-auto grid max-w-5xl items-center gap-8 px-5 py-12 @3xl:grid-cols-2 @3xl:py-20">
        <div className="flex flex-col items-start gap-4">
          {logo}
          <div style={{ color: theme.primaryColor }}>{category}</div>
          <h1 className="text-4xl leading-tight font-bold break-words @3xl:text-5xl">{title}</h1>
          {subtitle}
          <Meta event={event} />
          <CallToAction theme={theme} radius={radius} />
        </div>
        {event.bannerUrl ? (
          <img src={event.bannerUrl} alt="" className={`aspect-[4/3] w-full object-cover shadow-xl ${radius}`} />
        ) : (
          <div className={`aspect-[4/3] w-full ${radius}`} style={{ background: `linear-gradient(135deg, ${theme.primaryColor}, ${theme.primaryColor}55)` }} />
        )}
      </header>
    );
  }

  if (page.template === "minimal") {
    return (
      <header className="mx-auto flex max-w-3xl flex-col items-start gap-5 px-5 pt-14 pb-6">
        {logo}
        <div style={{ color: theme.primaryColor }}>{category}</div>
        <h1 className="text-5xl leading-none font-extrabold tracking-tight break-words @3xl:text-6xl">{title}</h1>
        {subtitle}
        <div className="w-full border-y border-current/15 py-4">
          <Meta event={event} />
        </div>
        <CallToAction theme={theme} radius={radius} />
        {event.bannerUrl && <img src={event.bannerUrl} alt="" className={`mt-4 max-h-96 w-full object-cover ${radius}`} />}
      </header>
    );
  }

  return (
    <header
      className="relative flex justify-center bg-cover bg-center px-5 py-20 text-center text-white @3xl:py-28"
      style={{
        backgroundImage: event.bannerUrl
          ? `linear-gradient(rgba(15,23,42,.65), rgba(15,23,42,.75)), url("${encodeURI(event.bannerUrl)}")`
          : `linear-gradient(135deg, ${theme.primaryColor}, #0f172a)`,
      }}
    >
      <div className="flex max-w-3xl flex-col items-center gap-5">
        {logo}
        {category}
        <h1 className="text-4xl leading-tight font-bold break-words @3xl:text-6xl">{title}</h1>
        {subtitle}
        <Meta event={event} centered />
        <CallToAction theme={theme} radius={radius} />
      </div>
    </header>
  );
}

const Paragraphs = ({ text, className = "" }) =>
  text ? <p className={`leading-relaxed whitespace-pre-line opacity-90 ${className}`}>{text}</p> : null;

const ExternalA = ({ href, children, className }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
    {children}
  </a>
);

/** One renderer per section type. */
const SECTIONS = {
  schedule: ({ section, theme }) => (
    <ol className="space-y-4 border-l-2 pl-5" style={{ borderColor: theme.primaryColor }}>
      {section.items.map((item, i) => (
        <li key={i}>
          <p className="text-sm font-semibold" style={{ color: theme.primaryColor }}>
            {item.subtitle}
          </p>
          <p className="font-semibold">{item.title}</p>
          <Paragraphs text={item.text} className="text-sm" />
        </li>
      ))}
    </ol>
  ),
  speakers: ({ section, theme, radius }) => (
    <ul className="grid gap-4 @lg:grid-cols-2 @3xl:grid-cols-3">
      {section.items.map((item, i) => (
        <li key={i} className={`border border-current/10 p-5 text-center ${radius}`}>
          {item.image ? (
            <img src={item.image} alt={item.title} className="mx-auto size-20 rounded-full object-cover" />
          ) : (
            <div
              className="mx-auto flex size-20 items-center justify-center rounded-full text-2xl font-bold"
              style={{ background: theme.primaryColor, color: readableOn(theme.primaryColor) }}
            >
              {item.title.slice(0, 1).toUpperCase()}
            </div>
          )}
          <p className="mt-3 font-semibold">{item.title}</p>
          <p className="text-sm" style={{ color: theme.primaryColor }}>
            {item.subtitle}
          </p>
          <Paragraphs text={item.text} className="mt-2 text-sm" />
        </li>
      ))}
    </ul>
  ),
  sponsors: ({ section, radius }) => (
    <ul className="flex flex-wrap gap-4">
      {section.items.map((item, i) => {
        const card = (
          <div className={`flex min-w-40 flex-col items-center gap-1 border border-current/10 px-6 py-4 ${radius}`}>
            {item.image ? <img src={item.image} alt={item.title} className="h-12 object-contain" /> : <p className="text-lg font-bold">{item.title}</p>}
            {item.subtitle && <p className="text-xs uppercase opacity-60">{item.subtitle}</p>}
          </div>
        );
        return <li key={i}>{item.link ? <ExternalA href={item.link}>{card}</ExternalA> : card}</li>;
      })}
    </ul>
  ),
  faq: ({ section, radius }) => (
    <div className="space-y-2">
      {section.items.map((item, i) => (
        <details key={i} className={`border border-current/10 px-4 py-3 ${radius}`}>
          <summary className="font-semibold">{item.title}</summary>
          <Paragraphs text={item.text} className="mt-2 text-sm" />
        </details>
      ))}
    </div>
  ),
  gallery: ({ section, radius }) => (
    <ul className="grid grid-cols-2 gap-3 @2xl:grid-cols-3">
      {section.items
        .filter((item) => item.image)
        .map((item, i) => (
          <li key={i}>
            <img src={item.image} alt={item.title} className={`aspect-square w-full object-cover ${radius}`} />
          </li>
        ))}
    </ul>
  ),
  venue: ({ event, theme }) =>
    event.mode === "online" ? (
      <p className="flex items-center gap-2 font-medium">
        <Video className="size-5" style={{ color: theme.primaryColor }} /> Online. The joining link is shared after you register.
      </p>
    ) : (
      <div className="space-y-2">
        <p className="flex items-start gap-2 font-medium">
          <MapPin className="mt-0.5 size-5 shrink-0" style={{ color: theme.primaryColor }} /> {event.venue}
        </p>
        <ExternalA
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.venue)}`}
          className="inline-flex items-center gap-1 text-sm underline"
        >
          Open in Google Maps <ExternalLink className="size-3.5" />
        </ExternalA>
      </div>
    ),
  contact: ({ event, theme }) => (
    <ul className="space-y-2">
      <li className="font-semibold">{event.organizerName}</li>
      {event.organizerDetails && <li className="text-sm opacity-80">{event.organizerDetails}</li>}
      <li className="flex items-center gap-2">
        <Mail className="size-4" style={{ color: theme.primaryColor }} />
        <a href={`mailto:${event.contactEmail}`} className="underline">
          {event.contactEmail}
        </a>
      </li>
      {event.contactPhone && (
        <li className="flex items-center gap-2">
          <Phone className="size-4" style={{ color: theme.primaryColor }} /> {event.contactPhone}
        </li>
      )}
    </ul>
  ),
};

/** Sections with nothing in them are hidden from visitors. */
function hasContent(section) {
  if (["venue", "contact"].includes(section.type)) return true;
  if (section.type === "about") return Boolean(section.content);
  return Boolean(section.content) || section.items.length > 0;
}

export function EventPage({ event, preview = false, onRefresh }) {
  const { page } = event;
  const { theme } = page;
  const radius = theme.corners === "square" ? "rounded-none" : "rounded-xl";
  const font = FONTS.find((f) => f.value === theme.font)?.stack;
  const remaining = event.seatsRemaining;

  return (
    <div data-event-page className="@container min-h-full" style={{ background: theme.backgroundColor, color: theme.textColor, fontFamily: font }}>
      {event.status === "cancelled" && (
        <p className="bg-red-600 px-4 py-3 text-center font-semibold text-white">This event has been cancelled.</p>
      )}
      <Hero event={event} radius={radius} />

      <div className="mx-auto grid max-w-5xl gap-10 px-5 py-12 @4xl:grid-cols-[1fr_22rem]">
        <main className="min-w-0 space-y-12">
          {page.highlights.length > 0 && (
            <ul className="grid gap-3 @lg:grid-cols-2">
              {page.highlights.map((highlight, i) => (
                <li key={i} className={`flex items-center gap-3 border border-current/10 p-4 font-medium ${radius}`}>
                  <Check className="size-5 shrink-0" style={{ color: theme.primaryColor }} />
                  {highlight}
                </li>
              ))}
            </ul>
          )}

          {page.sections
            .filter((s) => preview || hasContent(s))
            .map((section) => {
              const Body = SECTIONS[section.type];
              return (
                <section key={section.id}>
                  <h2 className="mb-4 text-2xl font-bold">{section.title}</h2>
                  <Paragraphs text={section.content} className="mb-4" />
                  {Body && <Body section={section} event={event} theme={theme} radius={radius} />}
                  {preview && !hasContent(section) && (
                    <p className="border border-dashed border-current/30 p-4 text-sm opacity-60">
                      Empty section — add content, or visitors will not see it.
                    </p>
                  )}
                </section>
              );
            })}

          {event.videoUrl && (
            <ExternalA href={event.videoUrl} className="inline-flex items-center gap-2 font-semibold underline">
              <Video className="size-5" /> Watch the promo video
            </ExternalA>
          )}
        </main>

        <aside id="register" className="scroll-mt-4">
          <div className="@4xl:sticky @4xl:top-4">
            <h2 className="mb-1 text-2xl font-bold">Register</h2>
            {remaining !== undefined && (
              <p className="mb-3 flex items-center gap-1.5 text-sm opacity-80">
                <Ticket className="size-4" /> {remaining} {remaining === 1 ? "seat" : "seats"} remaining
              </p>
            )}
            {preview || event.registration.open ? (
              <RegistrationForm event={event} preview={preview} onSoldOut={onRefresh} />
            ) : (
              <div className={`border border-current/20 p-5 font-medium ${radius}`}>{event.registration.message}</div>
            )}
          </div>
        </aside>
      </div>

      <footer className="border-t border-current/10 px-5 py-6 text-center text-sm opacity-60">
        Organized by {event.organization?.name || event.organizerName} · Powered by EventHub
      </footer>
    </div>
  );
}
