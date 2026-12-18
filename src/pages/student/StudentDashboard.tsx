import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";

// Values are "—" until real data exists (Phases 9 to 12). No invented statistics.
const stats = ["Practice sessions", "Examinations completed", "Average score", "Certificates"];

export default function StudentDashboard() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s}><p className="text-sm text-muted">{s}</p><p className="mt-1 font-display text-3xl font-bold">—</p></Card>
        ))}
      </div>
      <EmptyState title="No activity yet" description="Your recent practice sessions and examinations will appear here." />
    </div>
  );
}
