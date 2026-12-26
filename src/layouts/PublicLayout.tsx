import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Info, LayoutGrid, LogIn, Mail, Menu, ShieldCheck, UserPlus, Home, X, type LucideIcon } from "lucide-react";
import { site } from "@/config/site";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

const navItems: NavItem[] = [
  { to: "/", label: "Home", icon: Home },
  { to: "/streams", label: "Streams", icon: LayoutGrid },
  { to: "/about", label: "About", icon: Info },
  { to: "/verify", label: "Verify a certificate", icon: ShieldCheck },
  { to: "/about#contact", label: "Contact", icon: Mail },
];

function Brand() {
  return (
    <Link to="/" className="flex min-w-0 items-center gap-2.5">
      <span
        aria-hidden
        className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#0F5132] font-display text-lg font-extrabold text-white"
      >
        A
      </span>
      <span className="truncate font-display text-lg font-bold text-[#111114]">
        Aroon <span className="text-[#0F5132]">Academy</span>
      </span>
    </Link>
  );
}

export default function PublicLayout() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  // Close the drawer when the page changes.
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  // Close the drawer with the Escape key.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#111114]">
      <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              aria-expanded={open}
              className="grid h-10 w-10 place-items-center rounded-lg bg-[#0F5132] text-white transition hover:bg-[#0B3D26]"
            >
              <Menu size={20} aria-hidden />
            </button>
            <Brand />
          </div>

          <nav className="hidden items-center gap-6 text-sm font-semibold md:flex" aria-label="Main">
            <NavLink to="/streams" className="hover:text-[#0F5132]">Streams</NavLink>
            <NavLink to="/about" className="hover:text-[#0F5132]">About</NavLink>
            <NavLink to="/verify" className="hover:text-[#0F5132]">Verify</NavLink>
            <NavLink to="/login" className="hover:text-[#0F5132]">Sign in</NavLink>
            <Link
              to="/register"
              className="rounded-lg bg-[#0F5132] px-4 py-2 text-white transition hover:bg-[#0B3D26]"
            >
              Sign up
            </Link>
          </nav>

          <Link
            to="/register"
            className="rounded-lg bg-[#0F5132] px-3 py-2 text-sm font-semibold text-white md:hidden"
          >
            Sign up
          </Link>
        </div>
      </header>

      {/* Side drawer (mobile and tablet) */}
      <div
        className={`fixed inset-0 z-50 transition ${open ? "visible" : "invisible"}`}
        aria-hidden={!open}
      >
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-black/40 transition-opacity ${open ? "opacity-100" : "opacity-0"}`}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          className={`absolute right-0 top-0 flex h-full w-72 max-w-[85vw] flex-col bg-[#0F5132] text-white shadow-xl transition-transform duration-300 ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-white/15 px-5 py-4">
            <span className="font-display text-lg font-bold">Menu</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="grid h-10 w-10 place-items-center rounded-lg hover:bg-white/10"
            >
              <X size={20} aria-hidden />
            </button>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Drawer">
            {navItems.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="flex items-center gap-3 rounded-lg px-4 py-3 text-[15px] font-semibold hover:bg-white/10"
              >
                <Icon size={19} aria-hidden />
                {label}
              </Link>
            ))}
          </nav>

          <div className="space-y-2 border-t border-white/15 p-4">
            <Link
              to="/login"
              className="flex items-center justify-center gap-2 rounded-lg border border-white/40 px-4 py-3 font-semibold hover:bg-white/10"
            >
              <LogIn size={18} aria-hidden /> Sign in
            </Link>
            <Link
              to="/register"
              className="flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-3 font-semibold text-[#0F5132] hover:bg-zinc-100"
            >
              <UserPlus size={18} aria-hidden /> Sign up
            </Link>
          </div>
        </aside>
      </div>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-[#0B3D26] text-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
          <div className="space-y-3">
            <p className="font-display text-lg font-bold">Aroon Academy</p>
            <p className="text-sm text-white/75">
              Practice, timed exams, and performance tracking for Grades 9 to 12.
            </p>
          </div>
          <div className="space-y-2 text-sm">
            <p className="font-semibold">Quick links</p>
            <Link to="/streams" className="block text-white/75 hover:text-white">Streams</Link>
            <Link to="/about" className="block text-white/75 hover:text-white">About</Link>
            <Link to="/verify" className="block text-white/75 hover:text-white">Verify a certificate</Link>
            <Link to="/login" className="block text-white/75 hover:text-white">Sign in</Link>
          </div>
          <div className="space-y-2 text-sm">
            <p className="font-semibold">Leadership</p>
            <p className="text-white/75">Founder: {site.founder}</p>
            <p className="text-white/75">Haramaya University</p>
          </div>
        </div>
        <div className="border-t border-white/15">
          <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-white/60">
            © {new Date().getFullYear()} Aroon Academy. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
