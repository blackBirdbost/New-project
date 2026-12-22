import { Link, Outlet } from "react-router-dom";
import { site } from "@/config/site";

export default function PublicLayout() {
  const [first, ...rest] = site.name.split(" ");

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F7F8] text-[#111114]">
      <header className="sticky top-0 z-20 border-b-2 border-[#111114] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link to="/" className="flex items-center gap-2 font-display text-xl font-extrabold">
            <span aria-hidden className="grid h-9 w-9 place-items-center rounded-md bg-[#D71920] text-white">A</span>
            <span>
              {first} <span className="text-[#D71920]">{rest.join(" ")}</span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="hidden rounded-full border border-[#D71920] bg-red-50 px-3 py-1 text-xs font-semibold text-[#D71920] lg:inline">
              Founder: {site.founder}
            </span>
            <Link to="/login" className="px-3 py-2 font-semibold hover:text-[#D71920]">Log in</Link>
            <Link to="/register" className="rounded-md bg-[#D71920] px-4 py-2 font-semibold text-white hover:bg-[#B5151B]">
              Register
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1"><Outlet /></main>

      <footer className="border-t-2 border-[#111114] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} {site.name}. All rights reserved.</span>
          <nav className="flex flex-wrap gap-4">
            <Link to="/verify" className="hover:text-[#111114]">Verify a Certificate</Link>
            <Link to="/about#contact" className="hover:text-[#111114]">Contact</Link>
            <Link to="/login" className="hover:text-[#111114]">Log in</Link>
            <Link to="/register" className="hover:text-[#111114]">Register</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
