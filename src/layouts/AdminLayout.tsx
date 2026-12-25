import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu, X } from "lucide-react";
import Brand from "@/components/Brand";
import SidebarNav from "./SidebarNav";
import { adminNav } from "@/config/navigation";

export default function AdminLayout() {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-72 shrink-0 border-r border-line bg-white md:block">
        <div className="flex h-24 items-center px-5"><Brand size="lg" to="/admin" /></div>
        <SidebarNav items={adminNav} grouped />
      </aside>

      {open && (
        <div className="fixed inset-0 z-30 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="absolute inset-0 bg-black/40" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-80 max-w-[88vw] overflow-y-auto bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-4">
              <Brand size="sm" to="/admin" />
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="grid h-11 w-11 shrink-0 place-items-center"><X /></button>
            </div>
            <SidebarNav items={adminNav} grouped onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-line bg-white px-2 py-3 md:hidden">
          <button onClick={() => setOpen(true)} aria-label="Open menu" className="grid h-11 w-11 shrink-0 place-items-center"><Menu /></button>
          <Brand size="sm" to="/admin" />
        </header>
        <main className="flex-1 p-4 md:p-8"><Outlet /></main>
      </div>
    </div>
  );
}
