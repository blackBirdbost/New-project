import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";

// Values are "—" until they are calculated from real database records (Phase 12).
const stats = ["Total students", "Pending approval", "Subjects", "Chapters", "Questions", "Examinations"];

export default function AdminDashboard() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Administration</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {stats.map((s) => (
          <Card key={s}><p className="text-sm text-muted">{s}</p><p className="mt-1 font-display text-3xl font-bold">—</p></Card>
        ))}
      </div>
      <EmptyState title="Nothing to review" description="Pending student registrations will appear here once registration is live." />
    </div>
  );
}
