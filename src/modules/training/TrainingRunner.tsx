
import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { inputClass } from "@/components/ui/Field";
import MathText from "@/components/MathText";
import type {
  AnswerValue,
  StartResult,
  TQuestion,
} from "./trainingService";

const PAGE_SIZE = 5;

const isAnswered = (v: AnswerValue | undefined) =>
  v === undefined
    ? false
    : Array.isArray(v)
      ? v.some((x) => x.trim() !== "")
      : v.trim() !== "";

export default function TrainingRunner({
  data,
  busy,
  onSubmit,
  onCancel,
}: {
  data: StartResult;
  busy: boolean;
  onSubmit: (answers: Record<string, AnswerValue>) => void;
  onCancel: () => void;
}) {
  const questions = data.questions;
  const pageCount = Math.max(1, Math.ceil(questions.length / PAGE_SIZE));

  const [page, setPage] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});

  const answered = questions.filter((x) =>
    isAnswered(answers[x.id])
  ).length;

  const from = page * PAGE_SIZE;
  const to = Math.min(from + PAGE_SIZE, questions.length);
  const pageQuestions = questions.slice(from, to);
  const isLast = page >= pageCount - 1;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page]);

  const set = (id: string, v: AnswerValue) =>
    setAnswers((a) => ({ ...a, [id]: v }));

  const setItem = (
    q: TQuestion,
    len: number,
    i: number,
    value: string
  ) => {
    setAnswers((a) => {
      const current = a[q.id];
      const cur = Array.isArray(current)
        ? [...current]
        : Array<string>(len).fill("");

      cur[i] = value;
      return { ...a, [q.id]: cur };
    });
  };

  const submit = () => {
    const missing = questions.length - answered;

    if (
      missing > 0 &&
      !window.confirm(
        `You have ${missing} unanswered question${missing === 1 ? "" : "s"}. Submit anyway?`
      )
    ) {
      return;
    }

    onSubmit(answers);
  };

  const quit = () => {
    if (
      window.confirm(
        "Leave this practice session? Your answers will be lost."
      )
    ) {
      onCancel();
    }
  };

  const pageAnswered = (p: number) => {
    const start = p * PAGE_SIZE;
    const end = Math.min(start + PAGE_SIZE, questions.length);

    return questions
      .slice(start, end)
      .every((x) => isAnswered(answers[x.id]));
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <div className="flex items-center justify-between text-sm font-semibold">
          <span>
            Questions {from + 1} to {to} of {questions.length}
          </span>
          <span className="text-muted">{answered} answered</span>
        </div>

        <div
          className="mt-2 h-2 overflow-hidden rounded-full bg-line"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={questions.length}
          aria-valuenow={answered}
        >
          <div
            className="h-full bg-ink"
            style={{
              width: `${(answered / questions.length) * 100}%`,
            }}
          />
        </div>
      </div>

      {pageQuestions.map((q, offset) => {
        const number = from + offset + 1;
        const mine = answers[q.id];
        const fillCount = q.blanks ?? 1;
        const lefts = q.lefts ?? [];

        return (
          <Card key={q.id} className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted">
                Question {number} · {q.marks} mark
                {q.marks === 1 ? "" : "s"} · {q.difficulty}
              </p>

              <span
                className={`text-xs font-semibold ${
                  isAnswered(mine) ? "text-ok" : "text-muted"
                }`}
              >
                {isAnswered(mine) ? "Answered" : "Not answered"}
              </span>
            </div>

            <p className="font-display text-xl font-bold">
              <MathText>{q.statement}</MathText>
            </p>

            {q.type === "mcq" && (
              <div className="space-y-2">
                {q.options?.map((o) => {
                  const picked = mine === o.label;

                  return (
                    <button
                      key={o.label}
                      type="button"
                      onClick={() => set(q.id, o.label)}
                      aria-pressed={picked}
                      className={`flex w-full items-center gap-3 rounded-lg border px-3 py-3 text-left min-h-[48px] ${
                        picked
                          ? "border-ink bg-ink-tint"
                          : "border-line bg-white"
                      }`}
                    >
                      <span
                        className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border text-sm font-bold ${
                          picked
                            ? "border-ink bg-ink text-white"
                            : "border-line text-muted"
                        }`}
                      >
                        {o.label}
                      </span>

                      <span className="min-w-0">
                        <MathText>{o.text}</MathText>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {q.type === "fill_blank" && (
              <div className="space-y-2">
                {Array.from({ length: fillCount }, (_, i) => (
                  <input
                    key={i}
                    className={`${inputClass} mt-0`}
                    aria-label={`Blank ${i + 1}`}
                    placeholder={
                      fillCount > 1
                        ? `Blank ${i + 1}`
                        : "Your answer"
                    }
                    value={
                      Array.isArray(mine) ? mine[i] ?? "" : ""
                    }
                    onChange={(e) =>
                      setItem(q, fillCount, i, e.target.value)
                    }
                  />
                ))}
              </div>
            )}

            {q.type === "matching" && (
              <div className="space-y-3">
                {lefts.map((left, i) => (
                  <label
                    key={i}
                    className="block text-sm font-semibold"
                  >
                    <MathText>{left}</MathText>

                    <select
                      className={inputClass}
                      value={
                        Array.isArray(mine) ? mine[i] ?? "" : ""
                      }
                      onChange={(e) =>
                        setItem(
                          q,
                          lefts.length,
                          i,
                          e.target.value
                        )
                      }
                    >
                      <option value="">Select a match</option>

                      {q.rights?.map((r, j) => (
                        <option key={j} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            )}
          </Card>
        );
      })}

      <div className="flex gap-2">
        <Button
          variant="secondary"
          className="flex-1"
          disabled={page === 0}
          onClick={() => setPage(page - 1)}
        >
          Previous
        </Button>

        {!isLast ? (
          <Button
            className="flex-1"
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        ) : (
          <Button
            className="flex-1"
            disabled={busy}
            onClick={submit}
          >
            {busy ? "Grading" : "Submit"}
          </Button>
        )}
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold">
          Jump to questions
        </p>

        <div className="flex flex-wrap gap-2">
          {Array.from({ length: pageCount }, (_, p) => {
            const start = p * PAGE_SIZE + 1;
            const end = Math.min(
              (p + 1) * PAGE_SIZE,
              questions.length
            );
            const done = pageAnswered(p);

            return (
              <button
                key={p}
                onClick={() => setPage(p)}
                aria-label={`Questions ${start} to ${end}${done ? ", all answered" : ""}`}
                aria-pressed={p === page}
                className={`min-w-[64px] rounded-lg border px-3 py-2 text-sm font-semibold min-h-[44px] ${
                  p === page
                    ? "border-ink ring-2 ring-ink"
                    : "border-line"
                } ${done ? "bg-ink-tint text-ink-dark" : "bg-white"}`}
              >
                {start}-{end}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 pt-2">
        {!isLast && (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={submit}
          >
            Submit now
          </Button>
        )}

        <Button variant="ghost" onClick={quit}>
          Quit session
        </Button>
      </div>
    </div>
  );
}
