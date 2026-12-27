import { useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import AuthShell from "./AuthShell";
import Brand from "@/components/Brand";
import Field from "@/components/ui/Field";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/modules/authentication/AuthContext";
import { homePathFor } from "@/types/auth";

const formInput =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-[#059669] focus:ring-4 focus:ring-emerald-500/20";

export default function Login() {
  const { session, profile, roles, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && session) {
    return <Navigate to={profile?.account_status === "approved" ? homePathFor(roles) : "/pending"} replace />;
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    setSubmitting(false);
    if (err) setError("Incorrect email or password.");
  };

  return (
    <AuthShell title="Log in" intro="Sign in with your email and password.">
      <div className="mb-6 flex justify-center">
        <Brand size="lg" to="/" />
      </div>
      <form className="space-y-4" onSubmit={submit} noValidate>
        <Field label="Email">
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={formInput}
          />
        </Field>
        <Field label="Password">
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={formInput}
          />
        </Field>
        {error && <p role="alert" className="text-sm text-bad">{error}</p>}
        <button
          type="submit"
          disabled={submitting || !email || !password}
          className="w-full rounded-xl bg-[#064e3b] px-4 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-[#059669] disabled:opacity-60"
        >
          {submitting ? "Logging in…" : "Sign in"}
        </button>
        <p className="text-center text-sm text-slate-500">
          No account yet?{" "}
          <Link to="/register" className="font-semibold text-[#059669] hover:underline">
            Sign up
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
