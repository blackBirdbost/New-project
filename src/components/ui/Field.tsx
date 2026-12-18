import type { ReactNode } from "react";

export const inputClass = "mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 font-normal";

export default function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-semibold">
        {label}
        {children}
      </label>
      {error && <p role="alert" className="mt-1 text-sm text-bad">{error}</p>}
    </div>
  );
}
