import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { GraduationCap, Menu, X } from "lucide-react";
import { studentNav, studentBottomNav } from "@/config/navigation";

// Short names for the bottom bar
const shortLabels: Record<string, string> = {
  "/student": "Home",
  "/student/training": "Training",
  "/student/examinations": "Exams",
  "/student/results": "Results",
};

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden
        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border-2 border-brand bg-ink text-white"
      >
        <GraduationCap size={22} />
      </span>
      <div className="min-w-0">
        <p className={`truncate font-bold leading-tight text-ink ${compact ? "text-lg" : "text-xl"}`}>
          Aroon <span className="text-brand">Accadamy</span>
        </p>
        <p className="truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          Smart Exam Training
        </p>
      </div>
    </div>
  );
}

function MenuLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="space-y-1 p-3" aria-label="Student menu">
      {studentNav.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/student"}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-4 py-3 text-[15px] font-semibold transition ${
              isActive ? "bg-ink text-white" : "text-ink hover:bg-ink-tint"
            }`
          }
        >
          <Icon size={20} aria-hidden className="shrink-0" />
          <span className="truncate">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export default function StudentLayout() {
  const [open, setOpen] = useState(false);
  const bottom = studentNav.filter((n) => studentBottomNav.includes(n.to));

  return (
    <div className="min-h-screen bg-page md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-72 shrink-0 flex-col border-r border-line bg-white md:sticky md:top-0 md:flex md:h-screen">
        <div className="border-b border-line p-5">
          <Brand />
        </div>
        <div className="flex-1 overflow-y-auto">
          <MenuLinks />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line bg-page/95 px-4 py-4 backdrop-blur md:hidden">
          <Brand compact />
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-white text-ink"
          >
            <Menu size={22} />
          </button>
        </header>

        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-32 pt-6 md:px-8 md:pb-10 md:pt-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom bar */}
      <nav
        aria-label="Quick navigation"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-white px-2 pb-3 pt-2 md:hidden"
      >
        {bottom.map(({ to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/student"}
            className={({ isActive }) =>
              `flex min-w-0 flex-col items-center gap-1 py-1 text-[11px] font-semibold ${
                isActive ? "text-brand" : "text-muted"
              }`
            }
          >
            <Icon size={22} aria-hidden />
            <span className="truncate">{shortLabels[to]}</span>
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex min-w-0 flex-col items-center gap-1 py-1 text-[11px] font-semibold text-muted"
        >
          <Menu size={22} aria-hidden />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile menu drawer */}
      {open && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-ink/40"
          />
          <aside className="absolute right-0 top-0 flex h-full w-80 max-w-[88vw] flex-col rounded-l-3xl bg-white shadow-xl">
            <div className="flex items-center justify-between gap-3 border-b border-line p-5">
              <Brand compact />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line text-ink"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <MenuLinks onNavigate={() => setOpen(false)} />
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
