import { Link, NavLink, Outlet } from "react-router-dom";
import { site } from "@/config/site";

const linkBase =
  "whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 transition hover:bg-[#ecfdf5] hover:text-[#059669]";

export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-900">
      <header className="sticky top-0 z-40 w-full border-b border-emerald-900/10 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:h-[72px] sm:px-6 lg:px-8">
          <Link to="/" className="group flex min-w-0 shrink items-center gap-2.5 sm:gap-3">
            <span
              aria-hidden
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#064e3b] to-[#059669] font-display text-base font-extrabold text-white shadow-sm shadow-emerald-900/20 transition-transform group-hover:scale-105 sm:h-10 sm:w-10 sm:text-lg"
            >
              A
            </span>
            <span className="truncate font-display text-base font-bold tracking-tight text-slate-900 sm:text-xl">
              Aroon <span className="text-[#059669]">Academy</span>
            </span>
          </Link>

          <nav aria-label="Account" className="flex shrink-0 items-center gap-1 sm:gap-2">
            <NavLink to="/register" className={linkBase}>Sign up</NavLink>
            <NavLink
              to="/login"
              className="whitespace-nowrap rounded-xl bg-[#064e3b] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#059669]"
            >
              Sign in
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-emerald-900 bg-[#022c22] text-emerald-100/80">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-3 sm:px-6 sm:py-16 lg:px-8">
          <div>
            <div className="mb-4 flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-[#059669] to-[#10b981] font-display text-base font-extrabold text-white">
                A
              </span>
              <span className="font-display text-lg font-bold text-white">Aroon Academy</span>
            </div>
            <p className="max-w-xs text-sm leading-relaxed text-emerald-100/70">
              Practice, timed exams, and performance tracking for Grades 9 to 12.
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <Link to="/streams" className="block transition-colors hover:text-emerald-300">Streams</Link>
            <Link to="/about" className="block transition-colors hover:text-emerald-300">About</Link>
            <Link to="/verify" className="block transition-colors hover:text-emerald-300">Verify a certificate</Link>
          </div>

          <div className="text-sm">
            <p className="font-medium text-white">Founder: {site.founder}</p>
            <p className="mt-1 text-emerald-200/75">Haramaya University</p>
          </div>
        </div>
        <p className="border-t border-emerald-800/60 py-5 text-center text-xs text-emerald-200/60 sm:text-sm">
          © {new Date().getFullYear()} Aroon Academy. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
