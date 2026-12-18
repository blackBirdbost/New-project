import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Spinner from "@/components/ui/Spinner";
import { getAdminStats, type AdminStats } from "@/modules/students/studentService";

const cards: { key: keyof AdminStats; label: string }[] = [
  { key: "students", label: "Total students" },
  { key: "pending", label: "Pending approval" },
  { key: "approved", label: "Approved" },
  { key: "suspended", label: "Suspended" },
  { key: "subjects", label: "Subjects" },
  { key: "chapters", label: "Chapters" },
];

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getAdminStats().then(setStats).catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load statistics."));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Administration</h1>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {!stats && !error && <Spinner label="Loading statistics" />}

      {stats && stats.pending > 0 && (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-marker bg-marker/30">
          <p className="font-semibold">{stats.pending} student{stats.pending === 1 ? "" : "s"} waiting for approval</p>
          <Button to="/admin/students">Review</Button>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {cards.map(({ key, label }) => (
          <Card key={key}>
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-1 font-display text-3xl font-bold">{stats ? stats[key] : "—"}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
