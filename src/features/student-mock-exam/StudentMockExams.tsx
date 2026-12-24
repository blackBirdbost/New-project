import { useEffect, useState } from "react";
import { call } from "../admin-mock-exam/api";
import ExamScreen from "./ExamScreen";
import type { Attempt, Mock, Question, Result } from "./types";

type Row = Mock & { latest_percentage: number | null };

const primary = "w-full rounded-md bg-blue-600 p-3 font-medium text-white disabled:opacity-40";

export default function StudentMockExams() {
  const [mocks, setMocks] = useState<Row[]>([]);
  const [mock, setMock] = useState<Row | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [review, setReview] = useState<Question[] | null>(null);
  const [page, setPage] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setError("");
    try { await task(); }
    catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function loadList() {
    setMocks(await call("mock_student_list", {}));
  }

  useEffect(() => {
    run(loadList);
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

  async function open(m: Row) {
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
    run(loadList);
  }

  const subjects = [...new Set(mocks.map((m) => m.subject))].sort();

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">{mock ? mock.title : "Mock Exam"}</h1>
      {error && <p role="alert">{error}</p>}
      {mock && !attempt && <button className={primary} onClick={back}>Back to list</button>}

      {!mock && subjects.map((subject) => (
        <section key={subject} className="space-y-2">
          <h2 className="text-xl font-semibold">{subject}</h2>
          {mocks.filter((m) => m.subject === subject).map((m) => (
            <div key={m.id} className="space-y-2 rounded-md border-2 p-4">
              <p className="font-semibold">{m.title}</p>
              <p>{m.question_count} questions, {m.duration_minutes} min</p>
              <p>Last result: {m.latest_percentage === null ? "not taken" : `${m.latest_percentage}%`}</p>
              <button className={primary} disabled={busy} onClick={() => run(() => open(m))}>
                Open
              </button>
            </div>
          ))}
        </section>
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
            {result.latest.total - result.latest.answered} skipped
          </p>
          <button className={primary} disabled={busy}
            onClick={() => run(async () => {
              const r = await call("mock_student_review", { _attempt: result.latest!.attempt_id });
              setPage(0);
              setReview(r.questions);
            })}>
            Review answers
          </button>
          {result.can_reexam && (
            <button className={primary} disabled={busy} onClick={() => run(() => start(mock.id))}>
              ReExam
            </button>
          )}
        </div>
      )}

      {review && (
        <>
          <p className="font-semibold">Page {page + 1} of {Math.ceil(review.length / 10)}</p>
          {review.slice(page * 10, page * 10 + 10).map((q) => (
            <section key={q.position} className="space-y-2 rounded-md border-2 p-4">
              <p className="text-lg font-semibold">{q.position}. {q.statement}</p>
              {(["A", "B", "C", "D"] as const).map((l) => (
                <p key={l}
                  className={`rounded-md border p-2 ${q.correct === l ? "border-2 border-green-600 font-semibold" : ""}`}>
                  {l}. {q[`option_${l.toLowerCase()}` as "option_a"]}
                  {q.selected === l ? " (your answer)" : ""}
                  {q.correct === l ? " ✓" : ""}
                </p>
              ))}
              {!q.selected && <p>Skipped</p>}
              {q.explanation && <p>{q.explanation}</p>}
            </section>
          ))}
          <div className="flex gap-3">
            {page > 0 && <button className={primary} onClick={() => setPage(page - 1)}>Previous</button>}
            {(page + 1) * 10 < review.length && (
              <button className={primary} onClick={() => setPage(page + 1)}>Next</button>
            )}
          </div>
          <button className={primary} onClick={() => setReview(null)}>Back to result</button>
        </>
      )}
    </main>
  );
}
