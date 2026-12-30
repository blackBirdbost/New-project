
import { useState } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import MathText from "@/components/MathText";
import type { Review, ReviewItem } from "./trainingService";

const fmtTime = (s: number) =>
  `${Math.floor(s / 60)}m ${s % 60}s`;

const asList = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => String(x ?? "")) : [];

function Answer({ item }: { item: ReviewItem }) {
  const bad = "border-bad bg-red-50";
  const good = "border-ok bg-green-50";

  if (item.type === "mcq") {
    return (
      <ul className="space-y-1">
        {item.options?.map((o) => {
          const mine = item.student_answer === o.label;
          const cls = o.correct ? good : mine ? bad : "border-line";

          return (
            <li
              key={o.label}
              className={`rounded-lg border px-3 py-2 text-sm ${cls}`}
            >
              <span className="font-bold">{o.label}.</span>{" "}
              <MathText>{o.text}</MathText>

              {o.correct && (
                <span className="ml-2 font-semibold text-ok">
                  Correct answer
                </span>
              )}

              {mine && !o.correct && (
                <span className="ml-2 font-semibold text-bad">
                  Your answer
                </span>
              )}

              {mine && o.correct && (
                <span className="ml-2 font-semibold text-ok">
                  Your answer
                </span>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  if (item.type === "fill_blank") {
    const mine = asList(item.student_answer);

    return (
      <ul className="space-y-1 text-sm">
        {item.accepted?.map((alts, i) => (
          <li
            key={i}
            className="rounded-lg border border-line px-3 py-2"
          >
            {item.accepted && item.accepted.length > 1 && (
              <span className="font-semibold">
                Blank {i + 1}:{" "}
              </span>
            )}

            Your answer:{" "}
            <span className="font-semibold">
              <MathText>{mine[i] || "no answer"}</MathText>
            </span>

            <br />

            Accepted:{" "}
            <span className="font-semibold text-ok">
              <MathText>{alts.join(" / ")}</MathText>
            </span>
          </li>
        ))}
      </ul>
    );
  }

  const mine = asList(item.student_answer);

  return (
    <ul className="space-y-1 text-sm">
      {item.pairs?.map((p, i) => {
        const right =
          (mine[i] ?? "").trim().toLowerCase() ===
          p.right.trim().toLowerCase();

        return (
          <li
            key={i}
            className={`rounded-lg border px-3 py-2 ${
              right ? good : bad
            }`}
          >
            <span className="font-semibold">
              <MathText>{p.left}</MathText>
            </span>

            {" → your match: "}
            <MathText>{mine[i] || "none"}</MathText>

            {!right && (
              <span className="block text-ok">
                Correct: <MathText>{p.right}</MathText>
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function TrainingResult({
  review,
  onClose,
}: {
  review: Review;
  onClose: () => void;
}) {
  const [onlyWrong, setOnlyWrong] = useState(false);

  const s = review.session;

  const items = onlyWrong
    ? review.items.filter((i) => i.is_correct !== true)
    : review.items;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Card className="space-y-3 text-center">
        <p className="text-sm text-muted">Your score</p>

        <p className="font-display text-5xl font-bold">
          {Math.round(s.percentage)}%
        </p>

        <p className="font-semibold">
          {s.marks_obtained} of {s.total_marks} marks
        </p>

        <div className="flex flex-wrap justify-center gap-2">
          <Badge tone="success">{s.correct} correct</Badge>
          <Badge tone="danger">{s.incorrect} incorrect</Badge>
          <Badge tone="warning">{s.unanswered} unanswered</Badge>
          <Badge>{fmtTime(s.time_spent_seconds)}</Badge>
        </div>

        <Button onClick={onClose}>
          Back to Training Center
        </Button>
      </Card>

      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Review</h2>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="h-5 w-5"
            checked={onlyWrong}
            onChange={(e) => setOnlyWrong(e.target.checked)}
          />
          Only incorrect or unanswered
        </label>
      </div>

      {items.length === 0 && (
        <p className="text-muted">
          Nothing to show. Well done!
        </p>
      )}

      {items.map((item) => (
        <Card key={item.id} className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <p className="font-semibold">
              <MathText>{item.statement}</MathText>
            </p>

            {item.is_correct === true && (
              <Badge tone="success">correct</Badge>
            )}

            {item.is_correct === false && (
              <Badge tone="danger">incorrect</Badge>
            )}

            {item.is_correct === null && (
              <Badge tone="warning">unanswered</Badge>
            )}
          </div>

          <Answer item={item} />

          <p className="text-sm text-muted">
            {item.marks_awarded} / {item.marks} marks
          </p>

          {item.explanation && (
            <p className="rounded-lg bg-marker/40 px-3 py-2 text-sm">
              <MathText>{item.explanation}</MathText>
            </p>
          )}
        </Card>
      ))}
    </div>
  );
}
