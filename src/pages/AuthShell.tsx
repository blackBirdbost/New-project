import type { ReactNode } from "react";
import Card from "@/components/ui/Card";

export default function AuthShell({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <Card>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mt-1 text-muted">{intro}</p>
        <div className="mt-5">{children}</div>
      </Card>
    </div>
  );
}
