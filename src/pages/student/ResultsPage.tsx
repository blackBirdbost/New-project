import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Check, Clock } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import { listMyResults, type MyExamResult } from "@/modules/examinations/studentExamService";

const fmtTime = (s: number) => `${Math.floor(s / 60)}m ${s % 60}s`;

// Ring that fills up to the score. A null score shows a gray ring with a clock.
function ScoreRing({ value, color }: { value: number | null; color: string }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(Math.min(100, Math.max(0, value ?? 0))));
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <div className="relative grid h-28 w-28 shrink-0 place-items-center">
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r="44" fill="none" strokeWidth="8" className="stroke-gray-200" />
        {value !== null && (
          <circle
            cx="50" cy="50" r="44" fill="none" strokeWidth="8" stroke="currentColor"
            pathLength={100} strokeDasharray="100" strokeDashoffset={100 - shown}
            strokeLinecap={shown > 0 ? "round" : "butt"}
            className={`${color} transition-[stroke-dashoffset] duration-1000 ease-out motion-reduce:transition-none`}
          />
        )}
      </svg>
      {value !== null
        ? <span className="font-display text-2xl font-bold text-text">{Math.round(value)}%</span>
        : <Clock size={28} className="text-muted" aria-label="Score not available yet" />}
    </div>
  );
}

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
    <div className="space-y-7">
      <header className="space-y-2 border-b border-line pb-5">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Your progress</p>
        <h1 className="text-3xl font-extrabold tracking-tight text-text sm:text-4xl">My results</h1>
        <p className="max-w-2xl text-sm leading-6 text-muted">Review your examination scores and feedback.</p>
      </header>
      {justSubmitted && <p role="status" className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-semibold text-ok">Your examination was submitted.</p>}
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-bad">{error}</p>}
      {loading && <Spinner label="Loading results" />}
      {!loading && !error && results.length === 0 && (
        <EmptyState title="No results yet" description="Your examination results will appear here." action={<Button to="/student/examinations" variant="secondary">See examinations</Button>} />
      )}
      <div className="grid gap-3 lg:grid-cols-2">
        {results.map((r) => {
          const graded = r.visible && r.grading_status === "complete";
          const color = r.passed === null ? "text-ink" : r.passed ? "text-ok" : "text-bad";

          return (
            <Card key={r.attempt_id} className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-white text-muted">
                  <Check size={16} strokeWidth={3} aria-label="Exam taken" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-bold">{r.title}</p>
                  <p className="text-sm text-muted">{r.subject} · attempt {r.attempt_number} · {new Date(r.submitted_at).toLocaleDateString()}</p>
                </div>
                {graded && r.passed !== null && (
                  <Badge tone={r.passed ? "success" : "danger"}>{r.passed ? "Passed" : "Not passed"}</Badge>
                )}
              </div>

              <div className="flex items-center gap-4">
                <ScoreRing value={graded ? r.percentage ?? 0 : null} color={color} />
                {graded ? (
                  <dl className="grid flex-1 gap-1 text-sm">
                    <div className="flex justify-between gap-2"><dt className="text-muted">Marks</dt><dd className="font-semibold">{r.marks_obtained} of {r.total_marks}</dd></div>
                    <div className="flex justify-between gap-2"><dt className="text-muted">Pass mark</dt><dd className="font-semibold">{r.pass_percentage}%</dd></div>
                    <div className="flex justify-between gap-2"><dt className="text-muted">Time</dt><dd className="font-semibold">{fmtTime(r.time_spent_seconds)}</dd></div>
                  </dl>
                ) : (
                  <p className="flex-1 text-sm text-muted">
                    {!r.visible
                      ? "Your result has not been released yet."
                      : "Your written answers are waiting for your teacher. Your score will appear when grading is finished."}
                  </p>
                )}
              </div>

              {r.can_review
                ? <Link to={`/student/results/${r.attempt_id}`} className="flex min-h-[46px] items-center justify-center rounded-xl bg-ink px-4 font-semibold text-white transition-colors hover:bg-ink-dark">Review answers</Link>
                : <p className="text-sm text-muted">Answers can be reviewed after the examination window ends or all attempts are used.</p>}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
