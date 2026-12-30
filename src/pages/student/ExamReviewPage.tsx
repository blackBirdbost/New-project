
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import Spinner from "@/components/ui/Spinner";
import MathText from "@/components/MathText";
import {
  getExamReview,
  type ExamReview,
  type ReviewItem,
} from "@/modules/examinations/studentExamService";

const asList = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => String(x ?? "")) : [];

const good = "border-ok bg-green-50";
const bad = "border-bad bg-red-50";

function AnswerView({ item }: { item: ReviewItem }) {
  if (item.type === "mcq") {
    return (
      <ul className="space-y-1">
        {item.options?.map((o) => {
          const mine = item.student_answer === o.label;

          return (
            <li
              key={o.label}
              className={`rounded-lg border px-3 py-2 text-sm ${
                o.correct ? good : mine ? bad : "border-line"
              }`}
            >
              <span className="font-bold">{o.label}.</span>{" "}
              <MathText>{o.text}</MathText>

              {o.correct && (
                <span className="ml-2 font-semibold text-ok">
                  Correct answer
                </span>
              )}

              {mine && (
                <span
                  className={`ml-2 font-semibold ${
                    o.correct ? "text-ok" : "text-bad"
                  }`}
                >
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
              <span className="font-semibold">Blank {i + 1}: </span>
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

  if (item.type === "matching") {
    const mine = asList(item.student_answer);

    return (
      <ul className="space-y-1 text-sm">
        {item.pairs?.map((p) => {
          const given = mine[p.position - 1] ?? "";
          const right =
            given.trim().toLowerCase() === p.right.trim().toLowerCase();

          return (
            <li
              key={p.position}
              className={`rounded-lg border px-3 py-2 ${
                right ? good : bad
              }`}
            >
              <span className="font-semibold">
                <MathText>{p.left}</MathText>
              </span>

              {" → your match: "}
              <MathText>{given || "none"}</MathText>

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

  return (
    <div className="space-y-2 text-sm">
      <div className="rounded-lg border border-line px-3 py-2">
        <p className="font-semibold">Your answer</p>
        <p className="whitespace-pre-wrap">
          <MathText>
            {typeof item.student_answer === "string" &&
            item.student_answer.trim()
              ? item.student_answer
              : "No answer"}
          </MathText>
        </p>
      </div>

      {item.marking_guide && (
        <div className="rounded-lg border border-ok bg-green-50 px-3 py-2">
          <p className="font-semibold">Marking guide</p>
          <p className="whitespace-pre-wrap">
            <MathText>{item.marking_guide}</MathText>
          </p>
        </div>
      )}
    </div>
  );
}

export default function ExamReviewPage() {
  const { attemptId = "" } = useParams();

  const [review, setReview] = useState<ExamReview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [onlyWrong, setOnlyWrong] = useState(false);

  useEffect(() => {
    getExamReview(attemptId)
      .then(setReview)
      .catch((e: unknown) =>
        setError(
          e instanceof Error
            ? e.message
            : "Could not load the review."
        )
      );
  }, [attemptId]);

  const back = (
    <Link
      to="/student/results"
      className="inline-flex items-center gap-1 text-sm font-semibold text-ink"
    >
      <ArrowLeft size={16} aria-hidden />
      My results
    </Link>
  );

  if (error) {
    return (
      <div className="space-y-3">
        {back}
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad"
        >
          {error}
        </p>
      </div>
    );
  }

  if (!review) return <Spinner label="Loading review" />;

  const items = onlyWrong
    ? review.items.filter((i) => i.is_correct !== true)
    : review.items;

  const r = review.result;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {back}

      <Card className="space-y-2 text-center">
        <p className="font-semibold">{review.exam.title}</p>

        {r.grading_status === "complete" ? (
          <>
            <p className="font-display text-5xl font-bold">
              {Math.round(r.percentage)}%
            </p>

            <p className="text-sm text-muted">
              {r.marks_obtained} of {r.total_marks} marks
            </p>

            {r.passed !== null && (
              <div>
                <Badge tone={r.passed ? "success" : "danger"}>
                  {r.passed ? "passed" : "not passed"}
                </Badge>
              </div>
            )}
          </>
        ) : (
          <p className="text-sm">
            Some written answers are still waiting for your teacher.
          </p>
        )}
      </Card>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="h-5 w-5"
          checked={onlyWrong}
          onChange={(e) => setOnlyWrong(e.target.checked)}
        />
        Only incorrect or unanswered
      </label>

      {items.map((item) => (
        <Card key={item.id} className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <p className="whitespace-pre-wrap font-semibold">
              <MathText>{item.statement}</MathText>
            </p>

            {item.grading_status === "pending" && (
              <Badge tone="warning">waiting for teacher</Badge>
            )}

            {item.grading_status !== "pending" &&
              item.is_correct === true && (
                <Badge tone="success">correct</Badge>
              )}

            {item.grading_status !== "pending" &&
              item.is_correct === false && (
                <Badge tone="danger">
                  {item.marks_awarded > 0
                    ? "partly correct"
                    : "incorrect"}
                </Badge>
              )}
          </div>

          <AnswerView item={item} />

          {item.grading_status !== "pending" && (
            <p className="text-sm text-muted">
              {item.marks_awarded} / {item.marks} marks
            </p>
          )}

          {item.teacher_feedback && (
            <p className="rounded-lg bg-ink-tint px-3 py-2 text-sm">
              <span className="font-semibold">
                Teacher feedback:{" "}
              </span>
              <MathText>{item.teacher_feedback}</MathText>
            </p>
          )}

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
