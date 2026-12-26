import { Link } from "react-router-dom";
import type { ReactNode } from "react";

export default function PublicHeader({ right }: { right: ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-3 border-b-2 border-text bg-white px-4 py-3 sm:px-8">
      <Link to="/" className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#0F5132] font-display text-xl font-extrabold text-white"
        >
          A
        </span>
        <span className="truncate font-display text-lg font-bold text-text sm:text-xl">
          Aroon <span className="text-[#0F5132]">Academy</span>
        </span>
      </Link>
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">{right}</div>
    </header>
  );
}
