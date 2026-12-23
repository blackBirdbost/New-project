import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Card from "@/components/ui/Card";
import { listStudentAnnouncements, type StudentAnnouncement } from "@/modules/announcements/announcementService";

export default function MessageFromAdmin() {
  const [items, setItems] = useState<StudentAnnouncement[] | null>(null);

  useEffect(() => {
    listStudentAnnouncements()
      .then(setItems)
      .catch(() => setItems([]));
  }, []);

  const latest = items?.[0];

  return (
    <Card className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-muted">Message from admin</p>
        {items && items.length > 0 && (
          <Link to="/student/announcements" className="text-sm font-semibold text-ink underline">
            All messages
          </Link>
        )}
      </div>

      {items === null && <p className="text-sm text-muted">Loading…</p>}

      {items && items.length === 0 && (
        <p className="text-sm text-muted">No messages yet. Announcements for your grade will appear here.</p>
      )}

      {latest && (
        <div className="space-y-1">
          <p className="font-semibold">{latest.title}</p>
          <p className="line-clamp-3 whitespace-pre-line text-sm text-muted">{latest.body}</p>
          <p className="text-xs text-muted">{new Date(latest.created_at).toLocaleDateString()}</p>
        </div>
      )}
    </Card>
  );
}
