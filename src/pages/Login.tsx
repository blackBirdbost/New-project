import { useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import AuthShell from "./AuthShell";
import Brand from "@/components/Brand";
import Button from "@/components/ui/Button";
import Field, { inputClass } from "@/components/ui/Field";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/modules/authentication/AuthContext";
import { homePathFor } from "@/types/auth";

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
            className={inputClass}
          />
        </Field>
        <Field label="Password">
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </Field>
        {error && <p role="alert" className="text-sm text-bad">{error}</p>}
        <Button type="submit" className="w-full" disabled={submitting || !email || !password}>
          {submitting ? "Logging in…" : "Sign in"}
        </Button>
        <p className="text-center text-sm text-muted">
          No account yet?{" "}
          <Link to="/register" className="font-semibold text-[#0F5132] hover:underline">
            Sign up
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
