import { NavLink, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import type { NavItem } from "@/config/navigation";
import { useAuth } from "@/modules/authentication/AuthContext";

// The first matching rule wins. Unmatched items go to "Other", so nothing is hidden.
const rules: [string, RegExp][] = [
  ["Overview", /dashboard/i],
  ["Communication and system", /announce|message|analytic|audit|setting/i],
  ["Results", /result|grading|certificate/i],
  ["People", /student|teacher|role|user|approval/i],
  ["Assessments", /training|exam|mock/i],
  ["Academics", /grade|stream|subject|chapter|question|csv|import|resource/i],
];

const order = ["Overview", "People", "Academics", "Assessments", "Results", "Communication and system", "Other"];

const groupOf = (label: string) => rules.find(([, pattern]) => pattern.test(label))?.[0] ?? "Other";

export default function SidebarNav({
  items,
  onNavigate,
  grouped = false,
}: {
  items: NavItem[];
  onNavigate?: () => void;
  grouped?: boolean;
}) {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const logout = async () => {
    await signOut();
    onNavigate?.();
    navigate("/", { replace: true });
  };

  const renderItem = ({ to, label, icon: Icon }: NavItem) => (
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
  );

  return (
    <nav className="flex flex-col gap-1 p-3" aria-label="Main">
      {grouped
        ? order.map((group) => {
            const members = items.filter((item) => groupOf(item.label) === group);
            if (members.length === 0) return null;
            return (
              <div key={group} className="flex flex-col gap-1">
                <p className="px-3 pt-3 text-xs font-semibold text-muted">{group}</p>
                {members.map(renderItem)}
              </div>
            );
          })
        : items.map(renderItem)}
      <button onClick={logout} className="mt-3 flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-muted hover:bg-ink-tint min-h-[44px]">
        <LogOut size={18} aria-hidden /> Log out
      </button>
    </nav>
  );
}
