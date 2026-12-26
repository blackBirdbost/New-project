import { Link, Outlet } from "react-router-dom";
import { site } from "@/config/site";
import PublicHeader from "@/components/public/PublicHeader";

export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7F7F8] text-[#111114]">
      <div className="sticky top-0 z-20">
        <PublicHeader
          right={
            <>
              <span className="hidden rounded-full border border-[#0F5132] bg-green-50 px-3 py-1 text-xs font-semibold text-[#0F5132] lg:inline">
                Founder: {site.founder}
              </span>
              <Link to="/login" className="px-3 py-2 font-semibold hover:text-[#0F5132]">Log in</Link>
              <Link to="/register" className="rounded-md bg-[#D71920] px-4 py-2 font-semibold text-white hover:bg-[#B5151B]">
                Register
              </Link>
            </>
          }
        />
      </div>

      <main className="flex-1"><Outlet /></main>

      <footer className="border-t-2 border-[#111114] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Aroon Academy. All rights reserved.</span>
          <nav className="flex flex-wrap items-center gap-4">
            <Link to="/verify" className="hover:text-[#111114]">Verify a Certificate</Link>
            <Link to="/about#contact" className="hover:text-[#111114]">Contact</Link>
            <Link to="/login" className="hover:text-[#111114]">Log in</Link>
            <Link to="/register" className="rounded-md bg-[#0F5132] px-4 py-2 font-semibold text-white hover:bg-[#0B3D26]">
              Register
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
