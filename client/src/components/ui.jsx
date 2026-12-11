/** Small building blocks used across every screen. */
import { AlertCircle, CheckCircle2, ImagePlus, Inbox, Loader2, Trash2, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api.js";

export const cx = (...classes) => classes.filter(Boolean).join(" ");

const VARIANTS = {
  primary: "bg-brand-600 text-white hover:bg-brand-700 shadow-sm",
  secondary: "bg-white text-neutral-800 border border-neutral-200 hover:bg-neutral-50 shadow-xs",
  ghost: "text-neutral-600 hover:bg-neutral-100",
  danger: "bg-red-600 text-white hover:bg-red-700 shadow-sm",
};
const SIZES = { sm: "px-2.5 py-1.5 text-xs", md: "px-4 py-2 text-sm", lg: "px-5 py-3 text-base" };

export function Button({ variant = "primary", size = "md", loading, icon: Icon, to, className, children, ...props }) {
  const classes = cx(
    "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
  const content = (
    <>
      {loading ? <Loader2 className="size-4 animate-spin" /> : Icon && <Icon className="size-4" />}
      {children}
    </>
  );
  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" className={classes} {...props} disabled={loading || props.disabled}>
      {content}
    </button>
  );
}

export function IconButton({ icon: Icon, label, className, ...props }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={cx("rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-30", className)}
      {...props}
    >
      <Icon className="size-4" />
    </button>
  );
}

/** Label + control + error. `children` is a function that receives the props for the control. */
export function Field({ label, error, hint, required, className, children }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-neutral-700">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": error ? `${id}-error` : undefined })}
      {hint && !error && <p className="mt-1 text-xs text-neutral-500">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({ label, error, hint, className, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} required={props.required} className={className}>
      {(a11y) => <input className="input" {...a11y} {...props} />}
    </Field>
  );
}

export function Textarea({ label, error, hint, className, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} required={props.required} className={className}>
      {(a11y) => <textarea className="input min-h-24" {...a11y} {...props} />}
    </Field>
  );
}

export function Alert({ tone = "error", children, className }) {
  const styles = {
    error: "border-red-200 bg-red-50 text-red-800",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    warning: "border-amber-200 bg-amber-50 text-amber-800",
    info: "border-sky-200 bg-sky-50 text-sky-800",
  };
  const Icon = tone === "success" ? CheckCircle2 : AlertCircle;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cx("flex gap-2 rounded-lg border p-3 text-sm", styles[tone], className)}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function Spinner({ label = "Loading…" }) {
  return (
    <div className="flex flex-col items-center gap-3 py-20 text-neutral-500" role="status">
      <Loader2 className="size-7 animate-spin text-brand-600" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <Alert className="justify-center">{error.message}</Alert>
      <div className="mt-4 flex justify-center gap-2">
        {onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        )}
        <Button variant="ghost" to="/dashboard">
          Go to dashboard
        </Button>
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, children, action }) {
  return (
    <div className="px-6 py-10 text-center">
      <Icon className="mx-auto size-9 text-neutral-300" />
      <p className="mt-3 font-medium text-neutral-700">{title}</p>
      {children && <p className="mt-1 text-sm text-neutral-500">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* Soft tags: pastel background, saturated text. */
const BADGES = {
  green: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  red: "bg-red-50 text-red-600",
  gray: "bg-neutral-100 text-neutral-600",
  blue: "bg-sky-100/70 text-brand-600",
  purple: "bg-violet-100/70 text-violet-600",
  pink: "bg-fuchsia-100/60 text-fuchsia-600",
  orange: "bg-orange-100/60 text-orange-600",
};

export function Badge({ color = "gray", children }) {
  return <span className={cx("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap", BADGES[color])}>{children}</span>;
}

const CATEGORY_COLORS = {
  Conference: "purple",
  Workshop: "blue",
  Hackathon: "pink",
  Meetup: "orange",
  Seminar: "green",
  Cultural: "pink",
  Sports: "orange",
};

export const CategoryTag = ({ category }) => <Badge color={CATEGORY_COLORS[category] ?? "gray"}>{category}</Badge>;

/** Small coloured square with a number. Turns amber, then red, as an event fills up. */
export function CountSquare({ value, percent, title }) {
  const color = percent >= 85 ? "bg-[#f4461f]" : percent >= 50 ? "bg-[#f2b20a]" : "bg-[#12a87a]";
  return (
    <span title={title} className={cx("inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] px-1 text-xs font-semibold text-white", color)}>
      {value}
    </span>
  );
}

export function ProgressRing({ percent }) {
  const circumference = 2 * Math.PI * 7;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-neutral-500" title={`${percent}% full`}>
      <svg viewBox="0 0 18 18" className="size-4 -rotate-90" aria-hidden="true">
        <circle cx="9" cy="9" r="7" fill="none" strokeWidth="2.5" className="stroke-neutral-200" />
        <circle cx="9" cy="9" r="7" fill="none" strokeWidth="2.5" className="stroke-accent" strokeDasharray={`${(percent / 100) * circumference} ${circumference}`} />
      </svg>
      {percent}%
    </span>
  );
}

export const ProgressBar = ({ percent }) => (
  <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-200">
    <div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
  </div>
);

export const percentOf = (part, whole) => (whole ? Math.min(100, Math.round((part / whole) * 100)) : 0);

/** Underlined tabs. `tabs` is a list of [key, label, count?]. */
export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div role="tablist" className={cx("flex gap-5 overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_var(--color-neutral-200)]", className)}>
      {tabs.map(([key, label, count]) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={value === key}
          onClick={() => onChange(key)}
          className={cx(
            "flex items-center gap-2 border-b-2 pb-2.5 text-sm font-medium whitespace-nowrap",
            value === key ? "border-brand-600 text-brand-600" : "border-transparent text-neutral-500 hover:text-neutral-900",
          )}
        >
          {label}
          {count !== undefined && (
            <span className={cx("rounded-md px-1.5 text-xs", value === key ? "bg-brand-100" : "bg-neutral-100")}>{count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

/** Panel that slides in from the right. */
export function Drawer({ label, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="drawer my-0 mr-0 ml-auto h-dvh max-h-dvh w-full max-w-lg bg-white p-0 shadow-2xl backdrop:bg-neutral-900/35 sm:my-2 sm:mr-2 sm:h-[calc(100dvh-1rem)] sm:max-h-[calc(100dvh-1rem)] sm:rounded-2xl"
    >
      <div className="flex h-full flex-col">
        <div className="border-b border-neutral-200 px-5 py-3">
          <IconButton icon={X} label="Close" onClick={onClose} />
        </div>
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">{children}</div>
      </div>
    </dialog>
  );
}

export function StatusBadge({ event }) {
  if (event.takenDown) return <Badge color="red">Taken down</Badge>;
  if (event.status === "cancelled") return <Badge color="red">Cancelled</Badge>;
  if (event.status === "draft") return <Badge>Draft</Badge>;
  if (new Date(event.endsAt) < new Date()) return <Badge color="blue">Ended</Badge>;
  if (event.registrationClosed) return <Badge color="amber">Registrations closed</Badge>;
  return <Badge color="green">Published</Badge>;
}

export function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="rounded-xl border border-neutral-200/80 bg-surface p-4">
      <p className="flex items-center gap-2 text-sm text-neutral-500">
        <Icon className="size-4" /> {label}
      </p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {sub && <p className="text-xs text-neutral-500">{sub}</p>}
    </div>
  );
}

export function Modal({ title, onClose, children, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.showModal(); // native dialog: traps focus and closes on Escape
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={cx("m-auto w-[calc(100%-2rem)] rounded-xl p-0 shadow-xl backdrop:bg-neutral-900/50", wide ? "max-w-2xl" : "max-w-md")}
    >
      <div className="p-5">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <IconButton icon={X} label="Close" onClick={onClose} />
        </div>
        {children}
      </div>
    </dialog>
  );
}

/* ---- Toasts and confirmation dialog ---- */

const FeedbackContext = createContext(null);
export const useFeedback = () => useContext(FeedbackContext);

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [question, setQuestion] = useState(null);

  const toast = useCallback((message, tone = "success") => {
    const id = Math.random();
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);

  /** const ok = await confirm({ title, message, action, danger }) */
  const confirm = useCallback((options) => new Promise((resolve) => setQuestion({ ...options, resolve })), []);

  const answer = (value) => {
    question.resolve(value);
    setQuestion(null);
  };

  return (
    <FeedbackContext.Provider value={{ toast, confirm }}>
      {children}
      <div className="fixed right-4 bottom-4 z-50 flex w-[min(22rem,calc(100%-2rem))] flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <Alert key={t.id} tone={t.tone} className="shadow-lg">
            {t.message}
          </Alert>
        ))}
      </div>
      {question && (
        <Modal title={question.title} onClose={() => answer(false)}>
          <p className="text-sm text-neutral-600">{question.message}</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => answer(false)}>
              Go back
            </Button>
            <Button variant={question.danger ? "danger" : "primary"} onClick={() => answer(true)}>
              {question.action}
            </Button>
          </div>
        </Modal>
      )}
    </FeedbackContext.Provider>
  );
}

export function ImageUpload({ label, value, onChange, wide }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pick(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return setError("Image must be 5 MB or smaller");
    setBusy(true);
    setError("");
    try {
      onChange(await api.uploadImage(file));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="mb-1 text-sm font-medium text-neutral-700">{label}</p>
      <div className="flex items-center gap-2">
        <label
          className={cx(
            "flex cursor-pointer items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-neutral-300 bg-neutral-50 text-neutral-400 hover:border-brand-400 focus-within:ring-2 focus-within:ring-brand-300",
            wide ? "h-28 w-full" : "size-20",
          )}
        >
          {busy ? (
            <Loader2 className="size-5 animate-spin" />
          ) : value ? (
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex flex-col items-center gap-1 text-xs">
              <ImagePlus className="size-5" />
              Upload
            </span>
          )}
          <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" className="sr-only" onChange={pick} aria-label={label} />
        </label>
        {value && <IconButton icon={Trash2} label={`Remove ${label}`} onClick={() => onChange("")} />}
      </div>
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
