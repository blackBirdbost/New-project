import { NavLink, Outlet } from "react-router-dom";
import Logo from "@/components/Logo";
import SidebarNav from "./SidebarNav";
import { studentNav, studentBottomNav } from "@/config/navigation";

// Short names for the phone bottom bar
const shortLabels: Record<string, string> = {
  "/student": "Home",
  "/student/training": "Training",
  "/student/examinations": "Exams",
  "/student/results": "Results",
  "/student/profile": "Profile",
};

export default function StudentLayout() {
  const bottom = studentNav.filter((n) => studentBottomNav.includes(n.to));
  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-64 shrink-0 border-r border-line bg-white md:block">
        <div className="flex h-16 items-center px-4"><Logo to="/student" /></div>
        <SidebarNav items={studentNav} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center border-b border-line bg-white px-4 md:hidden"><Logo to="/student" /></header>
        <main className="flex-1 p-4 pb-24 md:p-8 md:pb-8"><Outlet /></main>
      </div>

      {/* Phone bottom bar; the full menu is reachable from the sidebar on larger screens. */}
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-white md:hidden" aria-label="Quick navigation">
        {bottom.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === "/student"} className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${isActive ? "text-ink" : "text-muted"}`}>
            <Icon size={20} aria-hidden /> {shortLabels[to] ?? label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
