import { Navigate, Outlet } from "react-router-dom";
import Spinner from "@/components/ui/Spinner";
import { useAuth } from "./AuthContext";
import { homePathFor, type AppRole } from "@/types/auth";

// Frontend route guard. The real protection is Row Level Security in the database.
export default function RequireAuth({ allow }: { allow: AppRole[] }) {
  const { session, profile, roles, loading } = useAuth();

  if (loading) return <div className="grid min-h-screen place-items-center"><Spinner /></div>;
  if (!session) return <Navigate to="/login" replace />;
  if (!profile || profile.account_status !== "approved") return <Navigate to="/pending" replace />;
  if (!roles.some((r) => allow.includes(r))) return <Navigate to={homePathFor(roles)} replace />;
  return <Outlet />;
}
