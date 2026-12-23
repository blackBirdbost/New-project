import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import { listStudentAnnouncements, type StudentAnnouncement } from "@/modules/announcements/announcementService";

export default function StudentAnnouncementsPage() {
  const [items, setItems] = useState<StudentAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listStudentAnnouncements()
      .then(setItems)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load messages."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">Messages from admin</h1>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {loading && <Spinner label="Loading messages" />}

      {!loading && !error && items.length === 0 && (
        <EmptyState title="No messages yet" description="Announcements for your grade will appear here." />
      )}

      {items.map((a) => (
        <Card key={a.id} className="space-y-2">
          <div className="flex items-start justify-between gap-3">
            <p className="font-semibold">{a.title}</p>
            <p className="shrink-0 text-xs text-muted">{new Date(a.created_at).toLocaleDateString()}</p>
          </div>
          <p className="whitespace-pre-line text-sm">{a.body}</p>
        </Card>
      ))}
    </div>
  );
}
