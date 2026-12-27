import type { ReactNode } from "react";

// Green border around a form, in the demo's emerald style. The inner panel stays white.
export default function FormFrame({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-3xl border border-emerald-200/90 border-t-4 border-t-[#059669] bg-white p-[3px] shadow-xl shadow-emerald-950/5">
      <div className="rounded-[calc(1.5rem-3px)] bg-white p-5 sm:p-8">{children}</div>
    </div>
  );
}
