import type { ReactNode } from "react";

// Red and gold border around a form. The inner panel stays white.
export default function FormFrame({ children }: { children: ReactNode }) {
  return (
    <div
      className="rounded-2xl p-[3px] shadow-sm"
      style={{ background: "linear-gradient(90deg, #B91C1C, #C9A227, #B91C1C)" }}
    >
      <div className="rounded-[13px] bg-white p-5 sm:p-7">{children}</div>
    </div>
  );
}
