import type { ReactNode } from "react";

const tones = { neutral: "bg-ink-tint text-ink-dark", success: "bg-green-100 text-ok", warning: "bg-marker/50 text-text", danger: "bg-red-100 text-bad" };

export default function Badge({ tone = "neutral", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}
