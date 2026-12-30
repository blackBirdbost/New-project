
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Spinner from "@/components/ui/Spinner";
import MathText from "@/components/MathText";
import QuestionInput from "@/modules/examinations/QuestionInput";
import {
  getAttempt,
  saveAnswers,
  submitExam,
  type AnswerValue,
  type AttemptPayload,
} from "@/modules/examinations/studentExamService";

type Answers = Record<string, AnswerValue>;
type SaveState = "saved" | "unsaved" | "saving" | "offline";

const isAnswered = (v: AnswerValue | undefined) =>
  v === undefined
    ? false
    : Array.isArray(v)
      ? v.some((x) => x.trim() !== "")
      : v.trim() !== "";

const clock = (total: number) => {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};

const saveLabel: Record<SaveState, string> = {
  saved: "All answers saved",
  unsaved: "Saving soon",
  saving: "Saving",
  offline:
    "Offline. Your answers are kept on this device and will sync when you reconnect.",
};

export default function ExamAttemptPage() {
  const { attemptId = "" } = useParams();
  const navigate = useNavigate();
  const storageKey = `exam-answers-${attemptId}`;

  const [data, setData] = useState<AttemptPayload | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [idx, setIdx] = useState(0);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const offset = useRef(0);
  const deadline = useRef(0);
  const dirty = useRef(false);
  const answersRef = useRef<Answers>({});
  const submitting = useRef(false);
  const finished = useRef(false);

  const leave = useCallback(() => {
    finished.current = true;
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Storage may be unavailable.
    }
    navigate("/student/results", {
      replace: true,
      state: { submitted: true },
    });
  }, [navigate, storageKey]);

  useEffect(() => {
    getAttempt(attemptId)
      .then((payload) => {
        if (payload.attempt.status === "submitted") {
          navigate("/student/results", { replace: true });
          return;
        }

        let local: Answers = {};

        try {
          const raw = localStorage.getItem(storageKey);
          if (raw) local = JSON.parse(raw) as Answers;
        } catch {
          // Ignore a broken backup.
        }

        const merged = { ...payload.answers, ...local };
        answersRef.current = merged;
        dirty.current =
          JSON.stringify(merged) !== JSON.stringify(payload.answers);

        offset.current =
          Date.parse(payload.attempt.server_now) - Date.now();
        deadline.current = Date.parse(payload.attempt.deadline_at);

        setAnswers(merged);
        setSaveState(dirty.current ? "unsaved" : "saved");
        setData(payload);
      })
      .catch((e: unknown) =>
        setError(
          e instanceof Error
            ? e.message
            : "Could not open the examination."
        )
      );
  }, [attemptId, navigate, storageKey]);

  const flush = useCallback(async () => {
    if (!dirty.current || finished.current || submitting.current) return;

    const snapshot = JSON.stringify(answersRef.current);
    setSaveState("saving");

    try {
      const res = await saveAnswers(attemptId, answersRef.current);

      if (res.status === "submitted") {
        leave();
        return;
      }

      if (JSON.stringify(answersRef.current) === snapshot) {
        dirty.current = false;
        setSaveState("saved");
      } else {
        setSaveState("unsaved");
      }
    } catch {
      setSaveState("offline");
    }
  }, [attemptId, leave]);

  const doSubmit = useCallback(async () => {
    if (submitting.current || finished.current) return;

    submitting.current = true;
    setBusy(true);
    setError(null);

    try {
      await submitExam(attemptId, answersRef.current);
      leave();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not submit. Check your connection and try again."
      );
      submitting.current = false;
      setBusy(false);
    }
  }, [attemptId, leave]);

  const change = (qid: string, value: AnswerValue) => {
    const next = { ...answersRef.current, [qid]: value };

    answersRef.current = next;
    dirty.current = true;

    setAnswers(next);
    setSaveState("unsaved");

    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Storage may be unavailable.
    }
  };

  useEffect(() => {
    if (!data) return;

    const t = setTimeout(flush, 2000);
    return () => clearTimeout(t);
  }, [answers, data, flush]);

  useEffect(() => {
    if (!data) return;

    const t = setInterval(flush, 10000);
    return () => clearInterval(t);
  }, [data, flush]);

  useEffect(() => {
    if (!data) return;

    const tick = () => {
      const left = Math.max(
        0,
        Math.floor(
          (deadline.current - (Date.now() + offset.current)) / 1000
        )
      );

      setRemaining(left);

      if (left === 0) doSubmit();
    };

    tick();

    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [data, doSubmit]);

  if (error && !data) {
    return (
      <div className="mx-auto max-w-md space-y-3">
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad"
        >
          {error}
        </p>
        <Button to="/student/examinations" variant="secondary">
          Back to examinations
        </Button>
      </div>
    );
  }

  if (!data) return <Spinner label="Opening your examination" />;

  const questions = data.questions;
  const q = questions[idx];

  const answeredCount = questions.filter((x) =>
    isAnswered(answers[x.id])
  ).length;

  const low = remaining !== null && remaining <= 60;

  const submit = () => {
    const missing = questions.length - answeredCount;

    const text =
      missing > 0
        ? `You have ${missing} unanswered question${missing === 1 ? "" : "s"}. Submit anyway? You cannot change your answers afterwards.`
        : "Submit your examination? You cannot change your answers afterwards.";

    if (window.confirm(text)) doSubmit();
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="sticky top-0 z-10 -mx-4 border-b border-line bg-page/95 px-4 py-2 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:p-0">
        <div className="flex items-center justify-between gap-3">
          <p className="truncate font-semibold">
            {data.attempt.title}
          </p>

          <p
            role="timer"
            aria-label="Time remaining"
            className={`font-display text-2xl font-bold ${
              low ? "text-bad" : "text-ink"
            }`}
          >
            {remaining === null ? "--:--" : clock(remaining)}
          </p>
        </div>

        <p
          className={`text-xs ${
            saveState === "offline" ? "text-bad" : "text-muted"
          }`}
        >
          {saveLabel[saveState]}
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad"
        >
          {error}
        </p>
      )}

      <div>
        <div className="flex items-center justify-between text-sm font-semibold">
          <span>
            Question {idx + 1} of {questions.length}
          </span>
          <span className="text-muted">{answeredCount} answered</span>
        </div>

        <div
          className="mt-2 h-2 overflow-hidden rounded-full bg-line"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={questions.length}
          aria-valuenow={answeredCount}
        >
          <div
            className="h-full bg-ink"
            style={{
              width: `${(answeredCount / questions.length) * 100}%`,
            }}
          />
        </div>
      </div>

      <Card className="space-y-4">
        <p className="text-sm text-muted">
          {q.marks} mark{q.marks === 1 ? "" : "s"}
        </p>

        <div className="whitespace-pre-wrap font-display text-xl font-bold">
          <MathText>{q.statement}</MathText>
        </div>

        <QuestionInput
          q={q}
          value={answers[q.id]}
          onChange={(v) => change(q.id, v)}
        />
      </Card>

      <div className="flex gap-2">
        <Button
          variant="secondary"
          className="flex-1"
          disabled={idx === 0}
          onClick={() => setIdx(idx - 1)}
        >
          Previous
        </Button>

        {idx < questions.length - 1 ? (
          <Button
            className="flex-1"
            onClick={() => setIdx(idx + 1)}
          >
            Next
          </Button>
        ) : (
          <Button
            className="flex-1"
            disabled={busy}
            onClick={submit}
          >
            {busy ? "Submitting" : "Submit"}
          </Button>
        )}
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold">Questions</p>

        <div className="flex flex-wrap gap-2">
          {questions.map((x, i) => (
            <button
              key={x.id}
              onClick={() => setIdx(i)}
              aria-label={`Question ${i + 1}${
                isAnswered(answers[x.id])
                  ? ", answered"
                  : ", not answered"
              }`}
              className={`h-11 w-11 rounded-lg border text-sm font-semibold ${
                i === idx
                  ? "border-ink ring-2 ring-ink"
                  : "border-line"
              } ${
                isAnswered(answers[x.id])
                  ? "bg-ink-tint text-ink-dark"
                  : "bg-white"
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>

      {idx < questions.length - 1 && (
        <Button
          variant="secondary"
          disabled={busy}
          onClick={submit}
        >
          Submit now
        </Button>
      )}
    </div>
  );
}
