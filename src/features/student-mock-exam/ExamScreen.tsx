import { useEffect, useRef, useState } from "react";
import { call } from "../admin-mock-exam/api";
import type { Attempt, Question } from "./types";

const primary = "flex-1 rounded-md bg-blue-600 p-3 font-medium text-white disabled:opacity-40";

export default function ExamScreen({ attempt, onDone }: { attempt: Attempt; onDone: () => void }) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [page, setPage] = useState(0);
  const [left, setLeft] = useState<number | null>(null);
  const [error, setError] = useState("");
  const saving = useRef<Promise<unknown>>(Promise.resolve());
  const submitting = useRef(false);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    call("mock_get_questions", { _attempt: attempt.id })
      .then(setQuestions)
      .catch((e) => setError(e.message));
    const tick = () =>
      setLeft(Math.max(0, Math.ceil((Date.parse(attempt.deadline) - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [attempt]);

  useEffect(() => {
    if (left === 0) submit();
  }, [left]);

  function choose(id: string, label: string) {
    setError("");
    setQuestions((qs) => qs.map((q) => (q.id === id ? { ...q, selected: label } : q)));
    saving.current = saving.current
      .then(() => call("mock_save_answer", { _attempt: attempt.id, _question: id, _label: label }))
      .catch((e) => {
        setError(`Not saved, choose again: ${e.message}`);
        setQuestions((qs) => qs.map((q) => (q.id === id ? { ...q, selected: null } : q)));
      });
  }

  async function submit() {
    if (submitting.current) return;
    submitting.current = true;
    try {
      await saving.current;
      await call("mock_submit", { _attempt: attempt.id });
      onDone();
    } catch (e: any) {
      if (e.message.includes("already submitted")) return onDone();
      setError(e.message);
      submitting.current = false;
    }
  }

  function go(next: number) {
    setPage(next);
    top.current?.scrollIntoView();
  }

  const pages = Math.ceil(questions.length / 10);
  const skipped = questions.filter((q) => !q.selected).length;

  return (
    <div ref={top} className="space-y-4">
      <p className="sticky top-0 border-b bg-background py-3 text-lg font-bold">
        Time: {left === null ? "" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}
        {" "}| Page {page + 1} of {pages || 1} | Answered {questions.length - skipped}/{questions.length}
      </p>
      {error && <p role="alert" className="font-medium">{error}</p>}

      {questions.slice(page * 10, page * 10 + 10).map((q) => (
        <fieldset key={q.id} className="space-y-2 rounded-md border-2 p-4">
          <p className="text-lg font-semibold">{q.position}. {q.statement}</p>
          {(["A", "B", "C", "D"] as const).map((l) => (
            <label key={l}
              className={`flex gap-3 rounded-md border p-3 text-base ${q.selected === l ? "border-2 border-blue-600 font-semibold" : ""}`}>
              <input type="radio" name={q.id} className="accent-blue-600"
                checked={q.selected === l} onChange={() => choose(q.id, l)} />
              {l}. {q[`option_${l.toLowerCase()}` as "option_a"]}
            </label>
          ))}
        </fieldset>
      ))}

      <div className="flex gap-3">
        {page > 0 && <button className={primary} onClick={() => go(page - 1)}>Previous</button>}
        {page < pages - 1 && <button className={primary} onClick={() => go(page + 1)}>Next</button>}
        {page === pages - 1 && (
          <button className={primary}
            onClick={() => {
              const locked = skipped * 4 > questions.length;
              const note = locked ? " ReExam will stay locked." : "";
              if (skipped && !window.confirm(`${skipped} skipped.${note} Submit?`)) return;
              submit();
            }}>
            Submit
          </button>
        )}
      </div>
    </div>
  );
}
