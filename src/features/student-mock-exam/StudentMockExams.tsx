import { useEffect, useState } from "react";
import { call } from "../admin-mock-exam/api";
import ExamScreen from "./ExamScreen";
import type { Attempt, Mock, Question, Result } from "./types";

const button = "w-full rounded-md border p-3 font-medium";

export default function StudentMockExams() {
  const [mocks, setMocks] = useState<Mock[]>([]);
  const [mock, setMock] = useState<Mock | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [review, setReview] = useState<Question[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setError("");
    try { await task(); }
    catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  }

  useEffect(() => {
    run(async () => setMocks(await call("mock_student_list", {})));
  }, []);

  async function showResult(id: string) {
    setResult(await call("mock_student_results", { _mock: id }));
    setAttempt(null);
    setReview(null);
  }

  async function start(id: string) {
    const s = await call("mock_start", { _mock: id });
    if (s.expired) return showResult(id);
    setResult(null);
    setAttempt({ id: s.attempt_id, deadline: s.deadline_at });
  }

  async function open(m: Mock) {
    setMock(m);
    const r: Result = await call("mock_student_results", { _mock: m.id });
    if (r.open_attempt_id) {
      try {
        await call("mock_get_questions", { _attempt: r.open_attempt_id });
      } catch (e: any) {
        if (!e.message.includes("Time is up")) throw e;
        await call("mock_submit", { _attempt: r.open_attempt_id });
        return showResult(m.id);
      }
      return start(m.id);
    }
    if (r.latest) setResult(r);
    else await start(m.id);
  }

  function back() {
    setMock(null);
    setAttempt(null);
    setResult(null);
    setReview(null);
    setError("");
  }

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">{mock ? mock.title : "Mock Exam"}</h1>
      {error && <p role="alert">{error}</p>}
      {mock && !attempt && <button onClick={back}>Back to list</button>}

      {!mock && mocks.map((m) => (
        <button key={m.id} className={button} disabled={busy} onClick={() => run(() => open(m))}>
          {m.subject}: {m.title} ({m.question_count} questions, {m.duration_minutes} min)
        </button>
      ))}
      {!mock && !busy && mocks.length === 0 && <p>No mock exams yet.</p>}

      {mock && attempt && (
        <ExamScreen attempt={attempt} onDone={() => run(() => showResult(mock.id))} />
      )}

      {mock && result?.latest && !review && (
        <div className="space-y-3">
          <p className="text-3xl font-bold">{result.latest.percentage}%</p>
          <p>
            {result.latest.correct} of {result.latest.total} correct,{" "}
            {result.latest.answered} answered
          </p>
          <button className={button} disabled={busy}
            onClick={() => run(async () => {
              const r = await call("mock_student_review", { _attempt: result.latest!.attempt_id });
              setReview(r.questions);
            })}>
            Review
          </button>
          {result.can_reexam && (
            <button className={button} disabled={busy} onClick={() => run(() => start(mock.id))}>
              ReExam
            </button>
          )}
        </div>
      )}

      {review && (
        <>
          {review.map((q) => (
            <section key={q.position} className="space-y-1 rounded-md border p-4">
              <p>{q.position}. {q.statement}</p>
              {(["A", "B", "C", "D"] as const).map((l) => (
                <p key={l}>{l}. {q[`option_${l.toLowerCase()}` as "option_a"]}</p>
              ))}
              <p className="font-medium">
                Your answer: {q.selected ?? "none"}. Correct: {q.correct}
              </p>
              {q.explanation && <p>{q.explanation}</p>}
            </section>
          ))}
          <button className={button} onClick={() => setReview(null)}>Back to result</button>
        </>
      )}
    </main>
  );
}
