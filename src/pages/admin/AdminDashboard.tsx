import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import { checkSupabaseConnection } from "@/services/connectionCheck";

// Values are "—" until they are calculated from real database records (Phase 12).
const stats = ["Total students", "Pending approval", "Subjects", "Chapters", "Questions", "Examinations"];

export default function AdminDashboard() {
  const [connected, setConnected] = useState<boolean | null>(null);

  useEffect(() => {
    checkSupabaseConnection().then(setConnected);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Administration</h1>
        {connected === null && <Badge>Checking database</Badge>}
        {connected === true && <Badge tone="success">Supabase connected</Badge>}
        {connected === false && <Badge tone="danger">Supabase not reachable</Badge>}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {stats.map((s) => (
          <Card key={s}><p className="text-sm text-muted">{s}</p><p className="mt-1 font-display text-3xl font-bold">—</p></Card>
        ))}
      </div>
      <EmptyState title="Nothing to review" description="Pending student registrations will appear here once registration is live." />
    </div>
  );
}
