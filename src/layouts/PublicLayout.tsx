import { Link, Outlet } from "react-router-dom";
import Logo from "@/components/Logo";
import Button from "@/components/ui/Button";

export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Logo />
          <nav className="flex items-center gap-1 sm:gap-2">
            <a href="/#streams" className="hidden px-3 text-sm font-semibold text-muted hover:text-ink md:inline">Grades and streams</a>
            <a href="/#about" className="hidden px-3 text-sm font-semibold text-muted hover:text-ink md:inline">About</a>
            <a href="/#contact" className="hidden px-3 text-sm font-semibold text-muted hover:text-ink md:inline">Contact</a>
            <Button to="/login" variant="ghost">Log in</Button>
            <Button to="/register">Register</Button>
          </nav>
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-muted sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} Smart Exam Training System</span>
       <span className="flex gap-4"><Link to="/verify" className="hover:text-ink">Verify a certificate</Link><Link to="/login" className="hover:text-ink">Log in</Link><Link to="/register" className="hover:text-ink">Register</Link></span> 
        </div>
      </footer>
    </div>
  );
}
