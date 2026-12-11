import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { EMAIL_PATTERN, isPhone } from "../../../shared/formRules.js";
import { Logo } from "../components/Layout.jsx";
import { Alert, Button, Input, Textarea } from "../components/ui.jsx";
import { api } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { useTitle } from "../lib/hooks.js";

function AuthShell({ title, subtitle, children, footer }) {
  useTitle(title);
  return (
    <div className="flex min-h-screen flex-col items-center bg-gradient-to-b from-brand-50 to-neutral-50 px-4 py-10">
      <Link to="/">
        <Logo />
      </Link>
      <div className="card mt-6 w-full max-w-lg p-6 sm:p-8">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mt-1 mb-6 text-sm text-neutral-500">{subtitle}</p>
        {children}
      </div>
      <p className="mt-4 text-sm text-neutral-600">{footer}</p>
    </div>
  );
}

/** Shared submit handling: client checks first, then the server. */
function useAuthForm(initial, validate, submit) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const bind = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (e) => setValues((v) => ({ ...v, [name]: e.target.value })),
  });

  async function onSubmit(e) {
    e.preventDefault();
    const problems = Object.fromEntries(Object.entries(validate(values)).filter(([, v]) => v));
    setErrors(problems);
    setMessage("");
    if (Object.keys(problems).length) return;
    setBusy(true);
    try {
      await submit(values);
    } catch (err) {
      setErrors(err.fields || {});
      setMessage(err.message);
      setBusy(false);
    }
  }

  return { bind, onSubmit, message, busy };
}

export function Login() {
  const { organization, setOrganization } = useAuth();
  const from = useLocation().state?.from || "/dashboard";
  const form = useAuthForm(
    { email: "", password: "" },
    (v) => ({
      email: !EMAIL_PATTERN.test(v.email.trim()) && "Enter a valid email address",
      password: !v.password && "Password is required",
    }),
    async (values) => setOrganization((await api.post("/auth/login", values)).organization),
  );

  if (organization) return <Navigate to={from} replace />;

  return (
    <AuthShell
      title="Log in"
      subtitle="Welcome back. Manage your events."
      footer={
        <>
          New here?{" "}
          <Link to="/signup" className="font-medium text-brand-600">
            Create an organization account
          </Link>
          <br />
          Platform admin?{" "}
          <Link to="/admin" className="font-medium text-brand-600">
            Admin login
          </Link>
        </>
      }
    >
      <form onSubmit={form.onSubmit} noValidate className="space-y-4">
        <Input label="Email" type="email" autoComplete="email" required {...form.bind("email")} />
        <Input label="Password" type="password" autoComplete="current-password" required {...form.bind("password")} />
        {form.message && <Alert>{form.message}</Alert>}
        <Button type="submit" loading={form.busy} className="w-full">
          Log in
        </Button>
      </form>
    </AuthShell>
  );
}

export function Signup() {
  const { organization, setOrganization } = useAuth();
  const [logo, setLogo] = useState(null);
  const form = useAuthForm(
    { name: "", email: "", phone: "", password: "", description: "" },
    (v) => ({
      name: !v.name.trim() && "Organization name is required",
      email: !EMAIL_PATTERN.test(v.email.trim()) && "Enter a valid email address",
      phone: !isPhone(v.phone.trim()) && "Enter a valid phone number",
      password: !(v.password.length >= 8 && /[A-Za-z]/.test(v.password) && /\d/.test(v.password)) && "At least 8 characters with a letter and a number",
    }),
    async (values) => {
      const body = new FormData();
      Object.entries(values).forEach(([k, v]) => body.append(k, v));
      if (logo) body.append("logo", logo);
      setOrganization((await api.post("/auth/signup", body)).organization);
    },
  );

  if (organization) return <Navigate to="/dashboard" replace />;

  return (
    <AuthShell
      title="Create your account"
      subtitle="Set up your organization to start publishing events."
      footer={
        <>
          Already registered?{" "}
          <Link to="/login" className="font-medium text-brand-600">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={form.onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Input label="Organization name" required className="sm:col-span-2" {...form.bind("name")} />
        <Input label="Email" type="email" autoComplete="email" required {...form.bind("email")} />
        <Input label="Phone" type="tel" autoComplete="tel" required {...form.bind("phone")} />
        <Input label="Password" type="password" autoComplete="new-password" required className="sm:col-span-2" hint="At least 8 characters with a letter and a number" {...form.bind("password")} />
        <Textarea label="Description" placeholder="What does your organization do?" className="sm:col-span-2" {...form.bind("description")} />
        <div className="sm:col-span-2">
          <label className="mb-1 block text-sm font-medium text-neutral-700" htmlFor="logo">
            Logo
          </label>
          <input
            id="logo"
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp"
            onChange={(e) => setLogo(e.target.files[0] || null)}
            className="block w-full text-sm text-neutral-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:font-medium file:text-brand-700"
          />
        </div>
        {form.message && <Alert className="sm:col-span-2">{form.message}</Alert>}
        <Button type="submit" loading={form.busy} className="sm:col-span-2">
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
