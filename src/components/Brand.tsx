import { Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";

const css = `
@keyframes sxFloat { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
@keyframes sxShine { 0% { background-position: 150% center; } 100% { background-position: -50% center; } }
@keyframes sxSweep { 0% { transform: translateX(-120%); } 55%, 100% { transform: translateX(120%); } }
.sx-float { animation: sxFloat 3.6s ease-in-out infinite; }
.sx-tile { position: relative; overflow: hidden; }
.sx-tile::after {
  content: ""; position: absolute; inset: 0;
  background: linear-gradient(115deg, transparent 35%, rgba(255,255,255,0.45) 50%, transparent 65%);
  animation: sxSweep 4.5s ease-in-out infinite;
}
.sx-shine {
  background: linear-gradient(90deg, #111827 0%, #111827 40%, #9ca3af 50%, #111827 60%, #111827 100%);
  background-size: 200% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: sxShine 5s linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  .sx-float, .sx-tile::after, .sx-shine { animation: none; }
}
`;

export default function Brand({ size = "lg", to = "/" }: { size?: "sm" | "lg"; to?: string }) {
  const big = size === "lg";
  return (
    <>
      <style>{css}</style>
      <Link to={to} className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden
          className={`sx-tile sx-float grid shrink-0 place-items-center rounded-2xl bg-ink text-white shadow-md ${
            big ? "h-14 w-14" : "h-10 w-10"
          }`}
        >
          <GraduationCap size={big ? 30 : 20} />
        </span>
        <span className="min-w-0">
          <span
            className={`sx-shine block font-display font-bold leading-tight ${big ? "text-2xl" : "text-base"}`}
          >
            Smart Exam Training
          </span>
          {big && (
            <span className="mt-1 inline-block rounded-full border border-line px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Aroon Accadamy
            </span>
          )}
        </span>
      </Link>
    </>
  );
}
