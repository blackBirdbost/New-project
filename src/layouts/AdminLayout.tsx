import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu, X } from "lucide-react";
import Logo from "@/components/Logo";
import SidebarNav from "./SidebarNav";
import { adminNav } from "@/config/navigation";

export default function AdminLayout() {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-64 shrink-0 border-r border-line bg-white md:block">
        <div className="flex h-16 items-center px-4"><Logo to="/admin" /></div>
        <SidebarNav items={adminNav} />
      </aside>

      {open && (
        <div className="fixed inset-0 z-30 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="absolute inset-0 bg-black/40" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 overflow-y-auto bg-white">
            <div className="flex h-14 items-center justify-between px-4">
              <Logo to="/admin" />
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="grid h-11 w-11 place-items-center"><X /></button>
            </div>
            <SidebarNav items={adminNav} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center gap-2 border-b border-line bg-white px-2 md:hidden">
          <button onClick={() => setOpen(true)} aria-label="Open menu" className="grid h-11 w-11 place-items-center"><Menu /></button>
          <span className="font-display font-bold">Administration</span>
        </header>
        <main className="flex-1 p-4 md:p-8"><Outlet /></main>
      </div>
    </div>
  );
              }
