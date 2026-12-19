import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import { listAvailableExams, startExam, type AvailableExam } from "@/modules/examinations/studentExamService";

const when = (iso: string) => new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

export default function StudentExaminationsPage() {
  const navigate = useNavigate();
  const [exams, setExams] = useState<AvailableExam[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listAvailableExams()
      .then(setExams)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load examinations."))
      .finally(() => setLoading(false));
  }, []);

  const begin = async (e: AvailableExam, resume: boolean) => {
    if (!resume && !window.confirm(`Start "${e.title}"? You have ${e.duration_minutes} minutes. The timer cannot be paused.`)) return;
    setBusyId(e.id);
    setError(null);
    try {
      const payload = await startExam(e.id);
      navigate(`/student/examinations/attempt/${payload.attempt.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the examination.");
      setBusyId(null);
    }
  };

  const action = (e: AvailableExam): ReactNode => {
    const now = Date.parse(e.server_now);
    if (e.active_attempt_id) return <Button disabled={busyId === e.id} onClick={() => begin(e, true)}>Resume</Button>;
    if (now < Date.parse(e.starts_at)) return <Badge tone="warning">Opens {when(e.starts_at)}</Badge>;
    if (now >= Date.parse(e.ends_at)) return <Badge>Ended</Badge>;
    if (e.attempts_used >= e.max_attempts) return <Badge>No attempts left</Badge>;
    return <Button disabled={busyId === e.id} onClick={() => begin(e, false)}>{e.attempts_used > 0 ? "Start another attempt" : "Start"}</Button>;
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Examinations</h1>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {loading && <Spinner label="Loading examinations" />}
      {!loading && exams.length === 0 && (
        <EmptyState title="No examinations" description="Examinations for your grade and stream will appear here when your teachers publish them." />
      )}
      <div className="grid gap-3 lg:grid-cols-2">
        {exams.map((e) => (
          <Card key={e.id} className="space-y-3">
            <div>
              <p className="font-display text-lg font-bold">{e.title}</p>
              <p className="text-sm text-muted">{e.subject}</p>
              {e.description && <p className="mt-1 text-sm">{e.description}</p>}
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted">Duration</dt><dd>{e.duration_minutes} minutes</dd>
              <dt className="text-muted">Total marks</dt><dd>{e.total_marks}</dd>
              <dt className="text-muted">Pass mark</dt><dd>{e.pass_percentage}%</dd>
              <dt className="text-muted">Attempts</dt><dd>{e.attempts_used} of {e.max_attempts} used</dd>
              <dt className="text-muted">Opens</dt><dd>{when(e.starts_at)}</dd>
              <dt className="text-muted">Closes</dt><dd>{when(e.ends_at)}</dd>
            </dl>
            <div>{action(e)}</div>
          </Card>
        ))}
      </div>
    </div>
  );
}
