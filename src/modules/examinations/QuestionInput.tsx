
import { inputClass } from "@/components/ui/Field";
import MathText from "@/components/MathText";
import type { AnswerValue, ExamQuestion } from "./studentExamService";

export default function QuestionInput({
  q,
  value,
  onChange,
}: {
  q: ExamQuestion;
  value: AnswerValue | undefined;
  onChange: (v: AnswerValue) => void;
}) {
  const list = (len: number): string[] =>
    Array.isArray(value) ? [...value] : Array<string>(len).fill("");

  if (q.type === "mcq") {
    return (
      <div className="space-y-2">
        {q.options?.map((o) => {
          const picked = value === o.label;

          return (
            <button
              key={o.label}
              type="button"
              onClick={() => onChange(o.label)}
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
    );
  }

  if (q.type === "fill_blank") {
    const n = q.blanks ?? 1;

    return (
      <div className="space-y-2">
        {Array.from({ length: n }, (_, i) => (
          <input
            key={i}
            className={`${inputClass} mt-0`}
            aria-label={`Blank ${i + 1}`}
            placeholder={n > 1 ? `Blank ${i + 1}` : "Your answer"}
            value={Array.isArray(value) ? value[i] ?? "" : ""}
            onChange={(e) => {
              const next = list(n);
              next[i] = e.target.value;
              onChange(next);
            }}
          />
        ))}
      </div>
    );
  }

  if (q.type === "matching") {
    const lefts = q.lefts ?? [];

    return (
      <div className="space-y-3">
        {lefts.map((left, i) => (
          <label key={i} className="block text-sm font-semibold">
            <MathText>{left}</MathText>

            <select
              className={inputClass}
              value={Array.isArray(value) ? value[i] ?? "" : ""}
              onChange={(e) => {
                const next = list(lefts.length);
                next[i] = e.target.value;
                onChange(next);
              }}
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
    );
  }

  return (
    <textarea
      className={inputClass}
      rows={8}
      aria-label="Your answer"
      placeholder="Write your answer here"
      value={typeof value === "string" ? value : ""}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
