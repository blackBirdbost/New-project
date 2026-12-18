import { NavLink, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import type { NavItem } from "@/config/navigation";
import { useAuth } from "@/modules/authentication/AuthContext";

export default function SidebarNav({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const logout = async () => {
    await signOut();
    onNavigate?.();
    navigate("/", { replace: true });
  };

  return (
    <nav className="flex flex-col gap-1 p-3" aria-label="Main">
      {items.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/student" || to === "/admin"}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold min-h-[44px] ${isActive ? "bg-ink text-white" : "text-text hover:bg-ink-tint"}`
          }
        >
          <Icon size={18} aria-hidden /> {label}
        </NavLink>
      ))}
      <button onClick={logout} className="mt-3 flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-muted hover:bg-ink-tint min-h-[44px]">
        <LogOut size={18} aria-hidden /> Log out
      </button>
    </nav>
  );
}
