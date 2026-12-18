import { Navigate, useNavigate } from "react-router-dom";
import AuthShell from "./AuthShell";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import { useAuth } from "@/modules/authentication/AuthContext";
import { homePathFor } from "@/types/auth";

const messages = {
  pending: {
    title: "Waiting for approval",
    text: "Your registration was received. An administrator will review it. Log in again later to check.",
  },
  rejected: {
    title: "Registration not approved",
    text: "Your registration was not approved. Contact your school administrator.",
  },
  suspended: {
    title: "Account suspended",
    text: "Your account is suspended. Contact your school administrator.",
  },
} as const;

const notFound = {
  title: "Account not found",
  text: "We could not load your account. Log out and try again.",
};

type MessageKey = keyof typeof messages;

export default function PendingApproval() {
  const { session, profile, roles, loading, signOut } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="grid place-items-center py-20">
        <Spinner />
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  const status = profile?.account_status;

  if (status === "approved") {
    return <Navigate to={homePathFor(roles)} replace />;
  }

  // Safely narrow status to valid keys in `messages`
  const msg =
    status && status in messages
      ? messages[status as MessageKey]
      : notFound;

  const logout = async () => {
    await signOut();
    navigate("/", { replace: true });
  };

  return (
    <AuthShell title={msg.title} intro={msg.text}>
      <Button variant="secondary" onClick={logout}>
        Log out
      </Button>
    </AuthShell>
  );
}
