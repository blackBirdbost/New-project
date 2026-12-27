import { GraduationCap } from "lucide-react";

const css = `
@keyframes pbSpin { to { transform: rotate(360deg); } }
.pb-ring-wrap { position: relative; border-radius: 9999px; }
.pb-ring {
  position: absolute; inset: 0; border-radius: 9999px;
  background: conic-gradient(#064e3b, #059669, #10b981, #34d399, #064e3b);
  -webkit-mask: radial-gradient(farthest-side, transparent 86%, #000 87%);
          mask: radial-gradient(farthest-side, transparent 86%, #000 87%);
  animation: pbSpin 5s linear infinite;
}
@media (prefers-reduced-motion: reduce) { .pb-ring { animation: none; } }
`;

export default function BrandCircle({ size = 260 }: { size?: number }) {
  return (
    <>
      <style>{css}</style>
      <div className="pb-ring-wrap" style={{ width: size, height: size }}>
        <div className="pb-ring" aria-hidden />
        <div className="absolute inset-[14%] grid place-items-center rounded-full bg-white text-center shadow-inner">
          <div className="px-4">
            <GraduationCap size={size * 0.13} className="mx-auto text-[#059669]" aria-hidden />
            <p className="mt-2 font-display font-extrabold leading-tight text-slate-900" style={{ fontSize: size * 0.085 }}>
              Smart Exam <span className="text-[#064e3b]">Training</span>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
