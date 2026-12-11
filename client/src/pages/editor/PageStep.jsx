/** Landing page builder: controls on the left, live preview on the right. */
import { Eye, Monitor, PenLine, Plus, Smartphone, Trash2 } from "lucide-react";
import { useState } from "react";
import { FONTS, SECTION_TYPES, TEMPLATES } from "../../../../shared/constants.js";
import { EventPage } from "../../components/EventPage.jsx";
import { SortableList } from "../../components/SortableList.jsx";
import { Button, Field, IconButton, ImageUpload, Input, Textarea, cx, useFeedback } from "../../components/ui.jsx";
import { api } from "../../lib/api.js";
import { newId } from "../../lib/format.js";
import { useUnsavedWarning } from "../../lib/hooks.js";
import { SaveBar, useSave } from "./SaveBar.jsx";

/** Which inputs each kind of section item needs. */
const ITEM_FIELDS = {
  schedule: { noun: "session", title: "Session title", subtitle: "Time", text: "Details" },
  speakers: { noun: "speaker", title: "Name", subtitle: "Role", text: "Short bio", image: "Photo" },
  sponsors: { noun: "sponsor", title: "Sponsor name", subtitle: "Tier (e.g. Gold)", link: "Website", image: "Logo" },
  faq: { noun: "question", title: "Question", text: "Answer" },
  gallery: { noun: "image", title: "Caption", image: "Image" },
};

const emptyItem = () => ({ title: "", subtitle: "", text: "", image: "", link: "" });

function SectionEditor({ section, update }) {
  const spec = ITEM_FIELDS[section.type];
  const items = section.items;
  const setItem = (index, patch) => update({ items: items.map((item, i) => (i === index ? { ...item, ...patch } : item)) });

  return (
    <>
      <Input label="Section heading" value={section.title} maxLength={150} onChange={(e) => update({ title: e.target.value })} />
      <Textarea label={spec ? "Intro text (optional)" : "Text"} value={section.content} onChange={(e) => update({ content: e.target.value })} />
      {section.type === "venue" && <p className="text-xs text-neutral-500">The venue address comes from the event details.</p>}
      {section.type === "contact" && <p className="text-xs text-neutral-500">Organizer email and phone come from the event details.</p>}
      {spec && (
        <div className="space-y-2">
          {items.map((item, i) => (
            <div key={i} className="space-y-2 rounded-lg bg-neutral-50 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-neutral-500 uppercase">
                  {spec.noun} {i + 1}
                </span>
                <IconButton icon={Trash2} label={`Remove ${spec.noun} ${i + 1}`} onClick={() => update({ items: items.filter((_, x) => x !== i) })} />
              </div>
              {spec.title && <Input label={spec.title} value={item.title} onChange={(e) => setItem(i, { title: e.target.value })} />}
              {spec.subtitle && <Input label={spec.subtitle} value={item.subtitle} onChange={(e) => setItem(i, { subtitle: e.target.value })} />}
              {spec.text && <Textarea label={spec.text} value={item.text} onChange={(e) => setItem(i, { text: e.target.value })} />}
              {spec.link && <Input label={spec.link} type="url" placeholder="https://" value={item.link} onChange={(e) => setItem(i, { link: e.target.value })} />}
              {spec.image && <ImageUpload label={spec.image} value={item.image} onChange={(image) => setItem(i, { image })} />}
            </div>
          ))}
          <Button variant="secondary" size="sm" icon={Plus} onClick={() => update({ items: [...items, emptyItem()] })}>
            Add {spec.noun}
          </Button>
        </div>
      )}
    </>
  );
}

function Panel({ title, children }) {
  return (
    <section className="card space-y-3 p-4">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function PageStep({ event, onSaved, onContinue, onBack }) {
  const { toast } = useFeedback();
  const [page, setPage] = useState(event.page);
  const [banner, setBanner] = useState(event.bannerUrl);
  const [openId, setOpenId] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [view, setView] = useState("edit"); // small screens show one side at a time
  const [device, setDevice] = useState("desktop");
  const controller = useSave(`/events/${event._id}/page`, onSaved);
  useUnsavedWarning(dirty);

  const change = (patch) => {
    setPage((p) => ({ ...p, ...patch }));
    setDirty(true);
  };
  const setTheme = (patch) => change({ theme: { ...page.theme, ...patch } });

  /** The banner belongs to the event, so it is saved as soon as it is uploaded. */
  async function changeBanner(bannerUrl) {
    try {
      const saved = await api.put(`/events/${event._id}/details`, { ...event, bannerUrl });
      setBanner(bannerUrl);
      onSaved(saved.event);
    } catch (err) {
      toast(err.message, "error");
    }
  }

  const addSection = (type) => {
    const section = { id: newId(), type, title: SECTION_TYPES.find((s) => s.value === type).label, content: "", items: [] };
    change({ sections: [...page.sections, section] });
    setOpenId(section.id);
  };

  const save = (then) =>
    controller.save({ ...page, highlights: page.highlights.map((h) => h.trim()).filter(Boolean) }, (saved) => {
      setPage(saved.page);
      setDirty(false);
      then?.();
    });

  const preview = {
    ...event,
    page,
    bannerUrl: banner,
    seatsRemaining: event.seatsRemaining,
    registration: { open: true },
  };

  return (
    <div>
      <div className="mb-3 flex gap-2 lg:hidden">
        <Button variant={view === "edit" ? "primary" : "secondary"} size="sm" icon={PenLine} onClick={() => setView("edit")}>
          Edit
        </Button>
        <Button variant={view === "preview" ? "primary" : "secondary"} size="sm" icon={Eye} onClick={() => setView("preview")}>
          Preview
        </Button>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[24rem_1fr]">
        <div className={cx("space-y-4", view !== "edit" && "hidden lg:block")}>
          <Panel title="Template">
            <div className="grid grid-cols-3 gap-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  title={t.hint}
                  aria-pressed={page.template === t.value}
                  onClick={() => change({ template: t.value })}
                  className={cx("rounded-lg border-2 px-2 py-3 text-sm font-medium", page.template === t.value ? "border-brand-600 bg-brand-50 text-brand-700" : "border-neutral-200 hover:border-neutral-300")}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="Appearance">
            <div className="grid grid-cols-3 gap-2">
              {[
                ["primaryColor", "Accent"],
                ["backgroundColor", "Background"],
                ["textColor", "Text"],
              ].map(([key, label]) => (
                <label key={key} className="text-xs font-medium text-neutral-600">
                  {label}
                  <input type="color" value={page.theme[key]} onChange={(e) => setTheme({ [key]: e.target.value })} className="mt-1 h-9 w-full cursor-pointer rounded border border-neutral-300 bg-white" />
                </label>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Font">
                {(a11y) => (
                  <select className="input" {...a11y} value={page.theme.font} onChange={(e) => setTheme({ font: e.target.value })}>
                    {FONTS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label="Corners">
                {(a11y) => (
                  <select className="input" {...a11y} value={page.theme.corners} onChange={(e) => setTheme({ corners: e.target.value })}>
                    <option value="rounded">Rounded</option>
                    <option value="square">Square</option>
                  </select>
                )}
              </Field>
            </div>
          </Panel>

          <Panel title="Header">
            <Input label="Headline" value={page.headline} maxLength={150} onChange={(e) => change({ headline: e.target.value })} />
            <Input label="Sub-headline" value={page.subheadline} maxLength={300} onChange={(e) => change({ subheadline: e.target.value })} />
            <ImageUpload label="Banner image" wide value={banner} onChange={changeBanner} />
            <Textarea
              label="Highlights"
              hint="One per line, up to 12"
              value={page.highlights.join("\n")}
              onChange={(e) => change({ highlights: e.target.value.split("\n").slice(0, 12) })}
            />
          </Panel>

          <Panel title="Sections">
            <p className="text-xs text-neutral-500">Drag or use the arrows to reorder. Click a section to edit it.</p>
            <SortableList
              items={page.sections}
              openId={openId}
              onToggle={setOpenId}
              onChange={(sections) => change({ sections })}
              renderTitle={(s) => s.title || SECTION_TYPES.find((t) => t.value === s.type)?.label}
              renderBody={(section, update) => <SectionEditor section={section} update={update} />}
            />
            <select className="input" value="" aria-label="Add a section" onChange={(e) => e.target.value && addSection(e.target.value)}>
              <option value="">+ Add a section…</option>
              {SECTION_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </Panel>
        </div>

        <div className={cx("lg:sticky lg:top-20", view !== "preview" && "hidden lg:block")}>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium text-neutral-500">Live preview</span>
            <div className="hidden gap-1 lg:flex">
              <IconButton icon={Monitor} label="Desktop preview" aria-pressed={device === "desktop"} className={device === "desktop" ? "bg-neutral-200" : ""} onClick={() => setDevice("desktop")} />
              <IconButton icon={Smartphone} label="Mobile preview" aria-pressed={device === "mobile"} className={device === "mobile" ? "bg-neutral-200" : ""} onClick={() => setDevice("mobile")} />
            </div>
          </div>
          <div className={cx("mx-auto h-[calc(100vh-12rem)] overflow-y-auto rounded-xl border border-neutral-300 bg-white shadow-inner", device === "mobile" && "max-w-[390px]")}>
            <EventPage event={preview} preview />
          </div>
        </div>
      </div>

      <SaveBar saving={controller.saving} error={controller.error} dirty={dirty} onBack={onBack} onSave={() => save()} onContinue={() => save(onContinue)} />
    </div>
  );
}
