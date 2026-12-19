import { useState } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { inputClass } from "@/components/ui/Field";
import type { AnswerValue, StartResult, TQuestion } from "./trainingService";

const isAnswered = (v: AnswerValue | undefined) =>
  v === undefined ? false : Array.isArray(v) ? v.some((x) => x.trim() !== "") : v.trim() !== "";

export default function TrainingRunner({ data, busy, onSubmit, onCancel }: {
  data: StartResult;
  busy: boolean;
  onSubmit: (answers: Record<string, AnswerValue>) => void;
  onCancel: () => void;
}) {
  const questions = data.questions;
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const q: TQuestion = questions[idx];

  const answered = questions.filter((x) => isAnswered(answers[x.id])).length;
  const set = (id: string, v: AnswerValue) => setAnswers((a) => ({ ...a, [id]: v }));

  const setItem = (len: number, i: number, value: string) => {
    const cur = Array.isArray(answers[q.id]) ? [...(answers[q.id] as string[])] : Array<string>(len).fill("");
    cur[i] = value;
    set(q.id, cur);
  };

  const submit = () => {
    const missing = questions.length - answered;
    if (missing > 0 && !window.confirm(`You have ${missing} unanswered question${missing === 1 ? "" : "s"}. Submit anyway?`)) return;
    onSubmit(answers);
  };

  const quit = () => {
    if (window.confirm("Leave this practice session? Your answers will be lost.")) onCancel();
  };

  const fillCount = q.blanks ?? 1;
  const lefts = q.lefts ?? [];
  const mine = answers[q.id];

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <div className="flex items-center justify-between text-sm font-semibold">
          <span>Question {idx + 1} of {questions.length}</span>
          <span className="text-muted">{answered} answered</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={answered}>
          <div className="h-full bg-ink" style={{ width: `${(answered / questions.length) * 100}%` }} />
        </div>
      </div>

      <Card className="space-y-4">
        <p className="text-sm text-muted">{q.marks} mark{q.marks === 1 ? "" : "s"} · {q.difficulty}</p>
        <p className="font-display text-xl font-bold">{q.statement}</p>

        {q.type === "mcq" && (
          <div className="space-y-2">
            {q.options?.map((o) => {
              const picked = mine === o.label;
              return (
                <button key={o.label} onClick={() => set(q.id, o.label)} aria-pressed={picked}
                  className={`flex w-full items-center gap-3 rounded-lg border px-3 py-3 text-left min-h-[48px] ${picked ? "border-ink bg-ink-tint" : "border-line bg-white"}`}>
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border text-sm font-bold ${picked ? "border-ink bg-ink text-white" : "border-line text-muted"}`}>{o.label}</span>
                  <span>{o.text}</span>
                </button>
              );
            })}
          </div>
        )}

        {q.type === "fill_blank" && (
          <div className="space-y-2">
            {Array.from({ length: fillCount }, (_, i) => (
              <input key={i} className={`${inputClass} mt-0`} aria-label={`Blank ${i + 1}`} placeholder={fillCount > 1 ? `Blank ${i + 1}` : "Your answer"}
                value={Array.isArray(mine) ? mine[i] ?? "" : ""} onChange={(e) => setItem(fillCount, i, e.target.value)} />
            ))}
          </div>
        )}

        {q.type === "matching" && (
          <div className="space-y-3">
            {lefts.map((left, i) => (
              <label key={i} className="block text-sm font-semibold">{left}
                <select className={inputClass} value={Array.isArray(mine) ? mine[i] ?? "" : ""} onChange={(e) => setItem(lefts.length, i, e.target.value)}>
                  <option value="">Select a match</option>
                  {q.rights?.map((r, j) => <option key={j} value={r}>{r}</option>)}
                </select>
              </label>
            ))}
          </div>
        )}
      </Card>

      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>Previous</Button>
        {idx < questions.length - 1
          ? <Button className="flex-1" onClick={() => setIdx(idx + 1)}>Next</Button>
          : <Button className="flex-1" disabled={busy} onClick={submit}>{busy ? "Grading" : "Submit"}</Button>}
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold">Jump to a question</p>
        <div className="flex flex-wrap gap-2">
          {questions.map((x, i) => (
            <button key={x.id} onClick={() => setIdx(i)} aria-label={`Question ${i + 1}${isAnswered(answers[x.id]) ? ", answered" : ", not answered"}`}
              className={`h-11 w-11 rounded-lg border text-sm font-semibold ${i === idx ? "border-ink ring-2 ring-ink" : "border-line"} ${isAnswered(answers[x.id]) ? "bg-ink-tint text-ink-dark" : "bg-white"}`}>
              {i + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 pt-2">
        {idx < questions.length - 1 && <Button variant="secondary" disabled={busy} onClick={submit}>Submit now</Button>}
        <Button variant="ghost" onClick={quit}>Quit session</Button>
      </div>
    </div>
  );
}
