import { useEffect, useRef, useState } from "react";
import { call } from "../admin-mock-exam/api";
import type { Attempt, Question } from "./types";

export default function ExamScreen({ attempt, onDone }: { attempt: Attempt; onDone: () => void }) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [left, setLeft] = useState<number | null>(null);
  const [error, setError] = useState("");
  const saving = useRef<Promise<unknown>>(Promise.resolve());
  const submitting = useRef(false);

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

  const unanswered = questions.filter((q) => !q.selected).length;

  return (
    <div className="space-y-4">
      <p className="sticky top-0 border-b bg-background py-2 font-bold">
        Time left: {left === null ? "" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}
      </p>
      {error && <p role="alert">{error}</p>}
      {questions.map((q) => (
        <fieldset key={q.id} className="space-y-2 rounded-md border p-4">
          <p>{q.position}. {q.statement}</p>
          {(["A", "B", "C", "D"] as const).map((l) => (
            <label key={l} className="flex gap-2">
              <input type="radio" name={q.id} checked={q.selected === l}
                onChange={() => choose(q.id, l)} />
              {l}. {q[`option_${l.toLowerCase()}` as "option_a"]}
            </label>
          ))}
        </fieldset>
      ))}
      <button className="w-full rounded-md border p-3 font-medium" disabled={!questions.length}
        onClick={() => {
          if (unanswered && !window.confirm(`${unanswered} unanswered. ReExam stays locked. Submit?`)) return;
          submit();
        }}>
        Submit
      </button>
    </div>
  );
}
