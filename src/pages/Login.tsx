import { Link } from "react-router-dom";
import AuthShell from "./AuthShell";
import Button from "@/components/ui/Button";

export default function Login() {
  return (
    <AuthShell title="Log in" intro="Sign in with your email and password.">
      {/* Placeholder form. Real authentication (Supabase Auth) is added in Phase 5. */}
      <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
        <label className="block text-sm font-semibold">Email
          <input type="email" autoComplete="email" className="mt-1 w-full rounded-lg border border-line px-3 py-2.5 font-normal" />
        </label>
        <label className="block text-sm font-semibold">Password
          <input type="password" autoComplete="current-password" className="mt-1 w-full rounded-lg border border-line px-3 py-2.5 font-normal" />
        </label>
        <Button type="submit" className="w-full" disabled>Log in</Button>
        <p className="text-sm text-muted">Sign-in is switched on in Phase 5. No account yet? <Link to="/register" className="font-semibold text-ink">Register</Link></p>
      </form>
    </AuthShell>
  );
}
