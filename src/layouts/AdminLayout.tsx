import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu, X } from "lucide-react";
import Brand from "@/components/Brand";
import SidebarNav from "./SidebarNav";
import NotificationBell from "@/modules/notifications/components/NotificationBell";
import { adminNav } from "@/config/navigation";

export default function AdminLayout() {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-72 shrink-0 border-r border-line bg-white shadow-soft md:sticky md:top-0 md:block md:h-screen md:overflow-y-auto">
        <div className="flex h-24 items-center border-b border-line/70 px-5">
          <Brand size="lg" to="/admin" />
        </div>

        <SidebarNav items={adminNav} grouped />
      </aside>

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

          <aside className="absolute left-0 top-0 h-full w-80 max-w-[88vw] overflow-y-auto border-r border-line bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-4">
              <Brand size="sm" to="/admin" />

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
              items={adminNav}
              grouped
              onNavigate={() => setOpen(false)}
            />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-2 border-b border-line bg-white/95 px-3 shadow-sm backdrop-blur md:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              className="grid h-11 w-11 shrink-0 place-items-center md:hidden"
            >
              <Menu />
            </button>

            <div className="md:hidden">
              <Brand size="sm" to="/admin" />
            </div>

            <h1 className="hidden text-sm font-semibold text-ink md:block">
              Admin Dashboard
            </h1>
          </div>

          <NotificationBell />
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
