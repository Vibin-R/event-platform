import { BarChart3, LayoutTemplate, ListChecks, Share2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Logo } from "../components/Layout.jsx";
import { Button } from "../components/ui.jsx";
import { useAuth } from "../lib/auth.jsx";
import { useTitle } from "../lib/hooks.js";

const FEATURES = [
  [LayoutTemplate, "Build your page", "Pick a template, add sections and match your colours. No code."],
  [ListChecks, "Ask what you need", "Design the registration form with nine field types."],
  [Share2, "Share one link", "Publish and collect sign-ups with automatic seat limits."],
  [BarChart3, "Manage attendees", "Search, filter, chart and export your participants."],
];

export function Home() {
  useTitle("");
  const { organization } = useAuth();
  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-50 via-white to-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <Logo />
        <div className="flex gap-2">
          {organization ? (
            <Button to="/dashboard">Go to dashboard</Button>
          ) : (
            <>
              <Button to="/login" variant="ghost">
                Log in
              </Button>
              <Button to="/signup">Sign up</Button>
            </>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-16 text-center">
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">
          Event pages and registrations, <span className="text-brand-600">in minutes</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-neutral-600">
          Create an event, publish a beautiful landing page and manage everyone who signs up. Free registrations, no payment setup.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button to={organization ? "/events/new" : "/signup"} size="lg">
            Create your event
          </Button>
        </div>
        <ul className="mt-20 grid gap-4 text-left sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(([Icon, title, text]) => (
            <li key={title} className="card p-5">
              <Icon className="size-6 text-brand-600" />
              <h2 className="mt-3 font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-neutral-600">{text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-12 text-sm text-neutral-500">
          Platform owner?{" "}
          <Link to="/admin" className="underline">
            Admin panel
          </Link>
        </p>
      </main>
    </div>
  );
}
