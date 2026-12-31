import { Link } from "react-router-dom";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";
const styles: Record<Variant, string> = {
  primary: "bg-ink text-white shadow-sm hover:bg-ink-dark hover:shadow-md",
  secondary: "border border-ink bg-white text-ink hover:bg-ink-tint hover:border-ink-dark",
  ghost: "text-ink hover:bg-ink-tint",
};
const base = "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50 min-h-[44px]";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: Variant; to?: string; children: ReactNode }

export default function Button({ variant = "primary", to, className = "", children, ...rest }: Props) {
  const cls = `${base} ${styles[variant]} ${className}`;
  if (to) return <Link to={to} className={cls}>{children}</Link>;
  return <button className={cls} {...rest}>{children}</button>;
}
