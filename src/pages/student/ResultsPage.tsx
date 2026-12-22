import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import { listMyResults, type MyExamResult } from "@/modules/examinations/studentExamService";

const fmtTime = (s: number) => `${Math.floor(s / 60)}m ${s % 60}s`;

export default function StudentResultsPage() {
  const location = useLocation();
  const justSubmitted = (location.state as { submitted?: boolean } | null)?.submitted === true;
  const [results, setResults] = useState<MyExamResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listMyResults()
      .then(setResults)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load your results."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">My results</h1>
      {justSubmitted && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-ok">Your examination was submitted.</p>}
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {loading && <Spinner label="Loading results" />}
      {!loading && !error && results.length === 0 && (
        <EmptyState title="No results yet" description="Your examination results will appear here." action={<Button to="/student/examinations" variant="secondary">See examinations</Button>} />
      )}
      <div className="grid gap-3 lg:grid-cols-2">
        {results.map((r) => (
          <Card key={r.attempt_id} className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display text-lg font-bold">{r.title}</p>
                <p className="text-sm text-muted">{r.subject} · attempt {r.attempt_number} · {new Date(r.submitted_at).toLocaleDateString()}</p>
              </div>
              {r.visible && r.grading_status === "complete" && r.passed !== null && (
                <Badge tone={r.passed ? "success" : "danger"}>{r.passed ? "passed" : "not passed"}</Badge>
              )}
            </div>

            {!r.visible && <p className="rounded-lg bg-marker/40 px-3 py-2 text-sm">Your result has not been released yet.</p>}
            {r.visible && r.grading_status === "pending" && (
              <p className="rounded-lg bg-marker/40 px-3 py-2 text-sm">Your written answers are waiting for your teacher. Your score will appear when grading is finished.</p>
            )}
            {r.visible && r.grading_status === "complete" && (
              <div>
                <p className="font-display text-4xl font-bold">{Math.round(r.percentage ?? 0)}%</p>
                <p className="text-sm text-muted">{r.marks_obtained} of {r.total_marks} marks · pass mark {r.pass_percentage}% · {fmtTime(r.time_spent_seconds)}</p>
              </div>
            )}

            {r.can_review
              ? <Link to={`/student/results/${r.attempt_id}`} className="inline-flex min-h-[44px] items-center font-semibold text-ink">Review answers</Link>
              : <p className="text-sm text-muted">Answers can be reviewed after the examination window ends or all attempts are used.</p>}
          </Card>
        ))}
      </div>
    </div>
  );
}
