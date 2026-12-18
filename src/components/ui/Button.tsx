import { Link } from "react-router-dom";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";
const styles: Record<Variant, string> = {
  primary: "bg-ink text-white hover:bg-ink-dark",
  secondary: "bg-white text-ink border border-line hover:border-ink",
  ghost: "text-ink hover:bg-ink-tint",
};
const base = "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 min-h-[44px]";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: Variant; to?: string; children: ReactNode }

export default function Button({ variant = "primary", to, className = "", children, ...rest }: Props) {
  const cls = `${base} ${styles[variant]} ${className}`;
  if (to) return <Link to={to} className={cls}>{children}</Link>;
  return <button className={cls} {...rest}>{children}</button>;
}
