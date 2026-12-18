import { Link } from "react-router-dom";
import AuthShell from "./AuthShell";
import EmptyState from "@/components/ui/EmptyState";
import Button from "@/components/ui/Button";

export default function Register() {
  return (
    <AuthShell title="Create your account" intro="Student registration needs approval from an administrator.">
      {/* The full form (SRS section 4) is built in Phase 5 together with validation and the approval workflow. */}
      <EmptyState title="Registration opens soon" description="The registration form is built in Phase 5, after the database and authentication are in place." action={<Button to="/" variant="secondary">Back to home</Button>} />
      <p className="mt-4 text-sm text-muted">Already registered? <Link to="/login" className="font-semibold text-ink">Log in</Link></p>
    </AuthShell>
  );
}
