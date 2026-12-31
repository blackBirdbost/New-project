import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { Menu, X } from "lucide-react";
import Brand from "@/components/Brand";
import SidebarNav from "./SidebarNav";
import NotificationBell from "@/modules/notifications/components/NotificationBell";
import { studentNav, studentBottomNav } from "@/config/navigation";

const shortLabels: Record<string, string> = {
  "/student": "Home",
  "/student/training": "Training",
  "/student/examinations": "Exams",
  "/student/results": "Results",
};

export default function StudentLayout() {
  const [open, setOpen] = useState(false);
  const bottom = studentNav.filter((n) => studentBottomNav.includes(n.to));

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-72 shrink-0 border-r border-line bg-white shadow-soft md:sticky md:top-0 md:block md:h-screen md:overflow-y-auto">
        <div className="flex h-24 items-center border-b border-line/70 px-5">
          <Brand size="lg" to="/student" />
        </div>
        <SidebarNav items={studentNav} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-line bg-white/95 px-4 shadow-sm backdrop-blur md:px-8">
          <div className="md:hidden">
            <Brand size="lg" to="/student" />
          </div>

          <div className="hidden md:block">
            <h1 className="text-sm font-bold text-ink">
              Student Dashboard
            </h1>
          </div>

          <NotificationBell />
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 pb-24 md:p-8 md:pb-8">
          <Outlet />
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-white/95 shadow-[0_-8px_24px_rgba(20,75,43,0.07)] backdrop-blur md:hidden"
        aria-label="Quick navigation"
      >
        {bottom.map(({ to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/student"}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${
                isActive ? "text-ink font-extrabold" : "text-muted hover:text-ink"
              }`
            }
          >
            <Icon size={20} aria-hidden />
            {shortLabels[to]}
          </NavLink>
        ))}

        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold text-muted hover:text-ink"
        >
          <Menu size={20} aria-hidden />
          More
        </button>
      </nav>

      {open && (
        <div
          className="fixed inset-0 z-30 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <button
            className="absolute inset-0 bg-black/40"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
          />

          <aside className="absolute right-0 top-0 h-full w-80 max-w-[88vw] overflow-y-auto border-l border-line bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-4">
              <Brand size="sm" to="/student" />

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="grid h-11 w-11 shrink-0 place-items-center"
              >
                <X />
              </button>
            </div>

            <SidebarNav
              items={studentNav}
              onNavigate={() => setOpen(false)}
            />
          </aside>
        </div>
      )}
    </div>
  );
}
