import { Link, NavLink, Outlet } from "react-router-dom";
import { site } from "@/config/site";

const linkBase =
  "rounded-md px-3 py-2 text-sm font-semibold text-[#111114] transition hover:bg-zinc-100 hover:text-[#B91C1C]";

export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#111114]">
      <header
        className="sticky top-0 z-40 border-b-2 bg-white"
        style={{ borderImage: "linear-gradient(90deg, #B91C1C, #C9A227, #B91C1C) 1" }}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <span
              aria-hidden
              className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#B91C1C] font-display text-lg font-extrabold text-white"
            >
              A
            </span>
            <span className="truncate font-display text-lg font-bold">
              Aroon <span className="text-[#B91C1C]">Academy</span>
            </span>
          </Link>

          <nav aria-label="Account" className="flex items-center gap-1 sm:gap-2">
            <NavLink to="/register" className={linkBase}>Create account</NavLink>
            <NavLink to="/register" className={linkBase}>Sign up</NavLink>
            <NavLink
              to="/login"
              className="rounded-md border border-[#C9A227] px-3 py-2 text-sm font-semibold text-[#111114] transition hover:bg-[#C9A227]/15"
            >
              Sign in
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-[#111114] text-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:grid-cols-3">
          <div>
            <p className="font-display text-lg font-bold">Aroon Academy</p>
            <p className="mt-2 text-sm text-white/70">
              Practice, timed exams, and performance tracking for Grades 9 to 12.
            </p>
          </div>
          <div className="space-y-2 text-sm">
            <Link to="/streams" className="block text-white/75 hover:text-[#C9A227]">Streams</Link>
            <Link to="/about" className="block text-white/75 hover:text-[#C9A227]">About</Link>
            <Link to="/verify" className="block text-white/75 hover:text-[#C9A227]">Verify a certificate</Link>
          </div>
          <div className="text-sm text-white/70">
            <p>Founder: {site.founder}</p>
            <p className="mt-1">Haramaya University</p>
          </div>
        </div>
        <p className="border-t border-white/15 py-4 text-center text-xs text-white/60">
          © {new Date().getFullYear()} Aroon Academy. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
