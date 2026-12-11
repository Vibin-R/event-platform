/** Platform admin: its own login, separate from organization accounts. */
import { Building2, CalendarRange, LogOut, Users } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Logo } from "../components/Layout.jsx";
import { Alert, Badge, Button, EmptyState, ErrorState, Input, Spinner, StatCard, StatusBadge, useFeedback } from "../components/ui.jsx";
import { api } from "../lib/api.js";
import { formatDate } from "../lib/format.js";
import { useApi, useTitle } from "../lib/hooks.js";

function AdminLogin({ onSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/admin/login", { email, password });
      await onSuccess();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-6">
        <Logo />
        <h1 className="text-xl font-bold">Platform admin</h1>
        <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <Alert>{error}</Alert>}
        <Button type="submit" loading={busy} className="w-full">
          Log in
        </Button>
        <Link to="/" className="block text-center text-sm text-neutral-500">
          Back to EventHub
        </Link>
      </form>
    </div>
  );
}

export function Admin() {
  useTitle("Admin");
  const { toast, confirm } = useFeedback();
  const { data, error, loading, reload } = useApi("/admin/overview");

  if (loading) return <Spinner />;
  if (error?.status === 401) return <AdminLogin onSuccess={reload} />;
  if (!data) return <ErrorState error={error} onRetry={reload} />;

  async function update(url, body, question) {
    if (question && !(await confirm(question))) return;
    try {
      await api.patch(url, body);
      await reload();
      toast("Updated");
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function logout() {
    await api.post("/admin/logout").catch(() => {});
    window.location.reload();
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
          <Logo />
          <Badge color="blue">Admin</Badge>
          <Button variant="ghost" size="sm" icon={LogOut} className="ml-auto" onClick={logout}>
            Log out
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard icon={Building2} label="Organizations" value={data.stats.organizations} />
          <StatCard icon={CalendarRange} label="Events" value={data.stats.events} />
          <StatCard icon={Users} label="Registrations" value={data.stats.registrations} />
        </div>

        <section className="card">
          <h2 className="border-b border-neutral-100 px-5 py-4 font-semibold">Organizations</h2>
          {!data.organizations.length && <EmptyState title="No organizations yet" />}
          <ul className="divide-y divide-neutral-100">
            {data.organizations.map((o) => (
              <li key={o._id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{o.name}</p>
                  <p className="truncate text-neutral-500">
                    {o.email} · {o.events} events · {o.registrations} registrations · joined {formatDate(o.createdAt)}
                  </p>
                </div>
                <Badge color={o.isActive ? "green" : "red"}>{o.isActive ? "Active" : "Deactivated"}</Badge>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    update(
                      `/admin/organizations/${o._id}`,
                      { isActive: !o.isActive },
                      o.isActive && { title: `Deactivate ${o.name}?`, message: "They will be logged out and their event pages hidden.", action: "Deactivate", danger: true },
                    )
                  }
                >
                  {o.isActive ? "Deactivate" : "Activate"}
                </Button>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h2 className="border-b border-neutral-100 px-5 py-4 font-semibold">All events</h2>
          {!data.events.length && <EmptyState title="No events yet" />}
          <ul className="divide-y divide-neutral-100">
            {data.events.map((e) => (
              <li key={e._id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{e.name}</p>
                  <p className="text-neutral-500">
                    {e.organization?.name} · {formatDate(e.startsAt)} · {e.registeredCount} registrations
                  </p>
                </div>
                <StatusBadge event={e} />
                {e.status === "published" && !e.takenDown && (
                  <Button size="sm" variant="ghost" to={`/event/${e.slug}`} target="_blank">
                    View
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    update(
                      `/admin/events/${e._id}`,
                      { takenDown: !e.takenDown, reason: "Reported as inappropriate." },
                      !e.takenDown && { title: `Take down "${e.name}"?`, message: "The public page will stop working immediately.", action: "Take down", danger: true },
                    )
                  }
                >
                  {e.takenDown ? "Restore" : "Take down"}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
