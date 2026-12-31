
import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import {
  listAvailableExams,
  startExam,
  type AvailableExam,
} from "@/modules/examinations/studentExamService";

const when = (iso: string) =>
  new Date(iso).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });

function formatCountdown(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));

  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [days, hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(" : ");
}

export default function StudentExaminationsPage() {
  const navigate = useNavigate();

  const [exams, setExams] = useState<AvailableExam[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [serverOffsetMs, setServerOffsetMs] = useState(0);

  // Update countdown every second.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  // Load available examinations.
  useEffect(() => {
    listAvailableExams()
      .then((items) => {
        setExams(items);

        // Synchronize countdown with server time.
        const serverTime = items[0]?.server_now
          ? Date.parse(items[0].server_now)
          : Number.NaN;

        if (Number.isFinite(serverTime)) {
          setServerOffsetMs(serverTime - Date.now());
        }
      })
      .catch((e: unknown) =>
        setError(
          e instanceof Error
            ? e.message
            : "Could not load examinations."
        )
      )
      .finally(() => setLoading(false));
  }, []);

  const begin = async (e: AvailableExam, resume: boolean) => {
    if (
      !resume &&
      !window.confirm(
        `Start "${e.title}"? You have ${e.duration_minutes} minutes. The timer cannot be paused.`
      )
    ) {
      return;
    }

    setBusyId(e.id);
    setError(null);

    try {
      const payload = await startExam(e.id);

      navigate(
        `/student/examinations/attempt/${payload.attempt.id}`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not start the examination."
      );

      setBusyId(null);
    }
  };

  const action = (e: AvailableExam): ReactNode => {
    const now = nowMs + serverOffsetMs;

    if (e.active_attempt_id) {
      return (
        <Button
          disabled={busyId === e.id}
          onClick={() => begin(e, true)}
        >
          Resume
        </Button>
      );
    }

    if (now < Date.parse(e.starts_at)) {
      return (
        <Badge tone="warning">
          Opens {when(e.starts_at)}
        </Badge>
      );
    }

    if (now >= Date.parse(e.ends_at)) {
      return <Badge>Ended</Badge>;
    }

    if (e.attempts_used >= e.max_attempts) {
      return <Badge>No attempts left</Badge>;
    }

    return (
      <Button
        disabled={busyId === e.id}
        onClick={() => begin(e, false)}
      >
        {e.attempts_used > 0
          ? "Start another attempt"
          : "Start"}
      </Button>
    );
  };

  return (
    <div className="space-y-7">
      <header className="space-y-2 border-b border-line pb-5">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Exam centre</p>
        <h1 className="text-3xl font-extrabold tracking-tight text-text sm:text-4xl">Examinations</h1>
        <p className="max-w-2xl text-sm leading-6 text-muted">Check your exam schedule, requirements and attempts.</p>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-bad"
        >
          {error}
        </p>
      )}

      {loading && (
        <Spinner label="Loading examinations" />
      )}

      {!loading && exams.length === 0 && (
        <EmptyState
          title="No examinations"
          description="Examinations for your grade and stream will appear here when your teachers publish them."
        />
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        {exams.map((e) => {
          const now = nowMs + serverOffsetMs;
          const startTime = Date.parse(e.starts_at);
          const endTime = Date.parse(e.ends_at);

          const isUpcoming = now < startTime;
          const isRunning = now >= startTime && now < endTime;

          return (
            <Card key={e.id} className="space-y-5 rounded-2xl border-line p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6">
              <div>
                <p className="font-display text-xl font-bold">
                  {e.title}
                </p>

                <p className="text-sm text-muted">
                  {e.subject}
                </p>

                {e.description && (
                  <p className="mt-1 text-sm">
                    {e.description}
                  </p>
                )}
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl bg-page p-4 text-sm">
                <dt className="text-muted">Duration</dt>
                <dd>{e.duration_minutes} minutes</dd>

                <dt className="text-muted">Total marks</dt>
                <dd>{e.total_marks}</dd>

                <dt className="text-muted">Pass mark</dt>
                <dd>{e.pass_percentage}%</dd>

                <dt className="text-muted">Attempts</dt>
                <dd>
                  {e.attempts_used} of {e.max_attempts} used
                </dd>

                <dt className="text-muted">Opens</dt>
                <dd>{when(e.starts_at)}</dd>

                <dt className="text-muted">Closes</dt>
                <dd>{when(e.ends_at)}</dd>
              </dl>

              {/* Live examination countdown */}
              {isUpcoming && (
                <div className="rounded-xl border border-line bg-white p-4 text-center">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Examination starts in
                  </p>

                  <p className="mt-2 font-display text-xl font-bold tabular-nums text-text sm:text-2xl">
                    {formatCountdown(startTime - now)}
                  </p>

                  <p className="mt-1 text-xs text-muted">
                    Days : Hours : Minutes : Seconds
                  </p>
                </div>
              )}

              {/* Examination has reached its opening time */}
              {isRunning && (
                <div className="rounded-xl border border-line bg-white p-3 text-center">
                  <p className="font-semibold text-ink">
                    EXAM STARTED
                  </p>
                </div>
              )}

              <div>{action(e)}</div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
