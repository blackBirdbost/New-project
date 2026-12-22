import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Button from "@/components/ui/Button";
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
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-ink">My results</h1>
        <p className="mt-2 text-muted">Review your past exam scores, marks, and answer breakdowns.</p>
      </div>

      {justSubmitted && (
        <p role="status" className="rounded-2xl border border-line bg-white px-4 py-3 text-sm font-semibold text-ink">
          Your examination was submitted.
        </p>
      )}
      {error && <p role="alert" className="rounded-2xl bg-brand-tint px-4 py-3 text-sm text-brand">{error}</p>}
      {loading && <Spinner label="Loading results" />}

      {!loading && !error && results.length === 0 && (
        <EmptyState
          title="No results yet"
          description="Your examination results will appear here."
          action={<Button to="/student/examinations" variant="secondary">See examinations</Button>}
        />
      )}

      <div className="space-y-4">
        {results.map((r) => {
          const released = r.visible && r.grading_status === "complete";
          const pending = r.visible && r.grading_status === "pending";

          return (
            <article key={r.attempt_id} className="space-y-4 rounded-2xl border border-line bg-white p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold leading-snug text-ink">{r.title}</h2>
                  <p className="mt-1 text-sm text-muted">
                    {r.subject} · attempt {r.attempt_number} · {new Date(r.submitted_at).toLocaleDateString()}
                  </p>
                </div>
                {released && r.passed !== null && (
                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                      r.passed ? "bg-ok/10 text-ok" : "bg-brand-tint text-brand"
                    }`}
                  >
                    {r.passed ? "passed" : "not passed"}
                  </span>
                )}
              </div>

              {released && (
                <div>
                  <p className="text-5xl font-bold tracking-tight text-ink">{Math.round(r.percentage ?? 0)}%</p>
                  <p className="mt-2 text-sm text-muted">
                    {r.marks_obtained} of {r.total_marks} marks · pass mark {r.pass_percentage}% · {fmtTime(r.time_spent_seconds)}
                  </p>
                </div>
              )}

              {pending && (
                <p className="rounded-xl bg-page px-4 py-3 text-sm text-muted">
                  Waiting for your teacher to grade written answers.
                </p>
              )}
              {!r.visible && (
                <p className="rounded-xl bg-page px-4 py-3 text-sm text-muted">
                  Your result has not been released yet.
                </p>
              )}

              <div className="border-t border-line pt-4">
                {r.can_review ? (
                  <Link
                    to={`/student/results/${r.attempt_id}`}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-brand"
                  >
                    Review answers <ArrowRight size={16} aria-hidden />
                  </Link>
                ) : (
                  <p className="text-sm text-muted">
                    Answers can be reviewed after the examination window ends or all attempts are used.
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
