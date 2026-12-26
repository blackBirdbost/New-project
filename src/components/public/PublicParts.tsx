import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Atom, BookOpen, Calculator, Coins, FlaskConical, Globe, HeartPulse, Hourglass,
  Languages, Laptop, Microscope, Sprout, Users, type LucideIcon,
} from "lucide-react";

const icons: Record<string, LucideIcon> = {
  Mathematics: Calculator,
  English: Languages,
  Physics: Atom,
  Chemistry: FlaskConical,
  Biology: Microscope,
  "Information Technology": Laptop,
  Geography: Globe,
  History: Hourglass,
  Economics: Coins,
  "Citizenship Education": Users,
  "Health & Physical Education": HeartPulse,
  Agriculture: Sprout,
};

export function subjectIcon(label: string): LucideIcon {
  return icons[label.split(" (")[0]] ?? BookOpen;
}

const base = "inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 font-semibold transition";

export function PrimaryLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className={`${base} bg-[#0F5132] text-white hover:bg-[#0B3D26]`}>
      {children}
    </Link>
  );
}

export function OutlineLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className={`${base} border border-zinc-300 bg-white text-[#111114] hover:bg-zinc-50`}>
      {children}
    </Link>
  );
}

export function Chip({ icon: Icon, children }: { icon?: LucideIcon; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-3 py-1 text-sm">
      {Icon && <Icon size={14} aria-hidden />}
      {children}
    </span>
  );
}
