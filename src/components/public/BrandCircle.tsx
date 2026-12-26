import { GraduationCap } from "lucide-react";

const css = `
@keyframes pbSpin { to { transform: rotate(360deg); } }
.pb-ring-wrap { position: relative; border-radius: 9999px; }
.pb-ring {
  position: absolute; inset: 0; border-radius: 9999px;
  background: conic-gradient(#D71920, #15803D, #D71920, #15803D, #D71920);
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
            <GraduationCap size={size * 0.13} className="mx-auto text-[#15803D]" aria-hidden />
            <p className="mt-2 font-display font-extrabold leading-tight text-text" style={{ fontSize: size * 0.085 }}>
              Smart Exam <span className="text-[#15803D]">Training</span>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
