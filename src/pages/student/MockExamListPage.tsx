import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import { listMyMockExams, type StudentMockItem } from "@/modules/mock/mockStudentService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

function statusText(m: StudentMockItem): string {
  if (m.in_progress) return "In progress";
  if (m.attempts_used === 0) return "Not taken yet";
  if (m.can_retake) return "Retake allowed";
  return "Taken";
}

export default function MockExamListPage() {
  const [items, setItems] = useState<StudentMockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listMyMockExams()
      .then(setItems)
      .catch((e) => setError(msg(e)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Mock exams</h1>
        <p className="text-muted">
          Questions from all chapters of your subject. Answer every question and submit to see your result.
        </p>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {loading && <Spinner label="Loading mock exams" />}

      {!loading && !error && items.length === 0 && (
        <EmptyState title="No mock exams yet" description="Mock exams published for your grade will appear here." />
      )}

      {items.map((m) => (
        <Card key={m.id} className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-lg font-bold">{m.title}</p>
              <p className="text-sm text-muted">{m.subject}</p>
            </div>
            <span className="shrink-0 rounded-full border border-line px-3 py-1 text-xs font-semibold">
              {statusText(m)}
            </span>
          </div>

          <p className="text-sm">
            {m.question_count} question{m.question_count === 1 ? "" : "s"} · {m.duration_minutes} min
          </p>
          {m.description && <p className="text-sm text-muted">{m.description}</p>}
          {m.latest_percentage !== null && (
            <p className="text-sm font-semibold">Latest result: {Math.round(m.latest_percentage)}%</p>
          )}

          <Button to={`/student/mock-exams/${m.id}`}>
            {m.in_progress ? "Continue" : m.attempts_used > 0 ? "View result" : "Start mock exam"}
          </Button>
        </Card>
      ))}
    </div>
  );
}
