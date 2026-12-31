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
        `group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors duration-150 min-h-[46px] ${
          isActive
            ? "bg-ink text-white shadow-sm"
            : "text-muted hover:bg-gray-100 hover:text-ink"
        }`
      }
    >
      <Icon size={19} aria-hidden className="shrink-0" />
      <span>{label}</span>
    </NavLink>
  );

  return (
    <nav className="flex flex-col gap-1 px-3 py-4" aria-label="Main">
      {grouped
        ? order.map((group) => {
            const members = items.filter((item) => groupOf(item.label) === group);
            if (members.length === 0) return null;
            return (
              <div key={group} className="mb-2 flex flex-col gap-1">
                <p className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-[0.14em] text-muted/80">{group}</p>
                {members.map(renderItem)}
              </div>
            );
          })
        : items.map(renderItem)}
      <div className="my-2 border-t border-line" />
      <button onClick={logout} className="mt-1 flex min-h-[46px] items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-muted transition-colors hover:bg-red-50 hover:text-bad">
        <LogOut size={19} aria-hidden /> Log out
      </button>
    </nav>
  );
}
