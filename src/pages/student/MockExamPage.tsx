import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Spinner from "@/components/ui/Spinner";
import {
  getMockQuestions, getMockReview, getMyMockResults, listMyMockExams, saveMockAnswer, startMockExam,
  submitMockExam, type MockQuestion, type MockResultSummary, type MockReview, type MockStart,
  type MockSubmitResult, type OptionLabel, type StudentMockItem,
} from "@/modules/mock/mockStudentService";

const PAGE_SIZE = 5;
const LABELS: OptionLabel[] = ["A", "B", "C", "D"];

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
const pad = (n: number) => String(n).padStart(2, "0");

function clock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

function optionOf(
  x: { option_a: string; option_b: string; option_c: string; option_d: string },
  label: OptionLabel
): string {
  if (label === "A") return x.option_a;
  if (label === "B") return x.option_b;
  if (label === "C") return x.option_c;
  return x.option_d;
}

type View = "loading" | "intro" | "taking" | "result" | "review";

export default function MockExamPage() {
  const { mockId = "" } = useParams();

  const [view, setView] = useState<View>("loading");
  const [meta, setMeta] = useState<StudentMockItem | null>(null);
  const [summary, setSummary] = useState<MockResultSummary | null>(null);
  const [start, setStart] = useState<MockStart | null>(null);
  const [questions, setQuestions] = useState<MockQuestion[]>([]);
  const [page, setPage] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [submitted, setSubmitted] = useState<MockSubmitResult | null>(null);
  const [review, setReview] = useState<MockReview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const pageCount = Math.max(1, Math.ceil(questions.length / PAGE_SIZE));
  const from = page * PAGE_SIZE;
  const to = Math.min(from + PAGE_SIZE, questions.length);
  const pageQuestions = questions.slice(from, to);
  const isLast = page >= pageCount - 1;

  const loadSummary = useCallback(async () => {
    const s = await getMyMockResults(mockId);
    setSummary(s);
    return s;
  }, [mockId]);

  useEffect(() => {
    let active = true;
    Promise.all([loadSummary(), listMyMockExams()])
      .then(([s, list]) => {
        if (!active) return;
        setMeta(list.find((m) => m.id === mockId) ?? null);
        setView(s.latest && !s.can_reexam && !s.open_attempt_id ? "result" : "intro");
      })
      .catch((e) => {
        if (!active) return;
        setError(msg(e));
        setView("intro");
      });
    return () => {
      active = false;
    };
  }, [loadSummary, mockId]);

  useEffect(() => {
    if (view !== "taking") return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [view]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page]);

  const deadlineMs = start ? new Date(start.deadline_at).getTime() : 0;
  const remaining = start ? deadlineMs - now : 0;

  const finish = async (auto: boolean) => {
    if (!start || submittingRef.current) return;
    submittingRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const result = await submitMockExam(start.attempt_id);
      setSubmitted(result);
      await loadSummary();
      setNotice(auto ? "Time is up. Your answers were submitted." : null);
      setView("result");
    } catch (e) {
      submittingRef.current = false;
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (view === "taking" && start && remaining <= 0) {
      void finish(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, remaining, start]);

  const begin = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    setSubmitted(null);
    setReview(null);
    try {
      const info = await startMockExam(mockId);
      const qs = await getMockQuestions(info.attempt_id);
      submittingRef.current = false;
      setStart(info);
      setQuestions(qs);
      setPage(0);
      setNow(Date.now());
      setView("taking");
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const choose = async (q: MockQuestion, label: OptionLabel) => {
    if (!start) return;
    const previous = q.selected;
    setQuestions((list) => list.map((x) => (x.id === q.id ? { ...x, selected: label } : x)));
    try {
      await saveMockAnswer(start.attempt_id, q.id, label);
    } catch (e) {
      setQuestions((list) => list.map((x) => (x.id === q.id ? { ...x, selected: previous } : x)));
      setError(msg(e));
    }
  };

  const openReview = async () => {
    if (!summary?.latest) return;
    setBusy(true);
    setError(null);
    try {
      setReview(await getMockReview(summary.latest.attempt_id));
      setView("review");
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const answeredCount = questions.filter((q) => q.selected !== null).length;
  const unanswered = questions.length - answeredCount;

  const pageAnswered = (p: number) => {
    const s = p * PAGE_SIZE;
    const e = Math.min(s + PAGE_SIZE, questions.length);
    return questions.slice(s, e).every((q) => q.selected !== null);
  };

  const confirmSubmit = () => {
    const text =
      unanswered > 0
        ? `${unanswered} question${unanswered === 1 ? " is" : "s are"} not answered. Submit anyway?`
        : "Submit your mock exam now? You cannot change answers after this.";
    if (window.confirm(text)) void finish(false);
  };

  const title = meta?.title ?? "Mock exam";
  const latest = summary?.latest ?? null;

  if (view === "loading") {
    return <Spinner label="Loading mock exam" />;
  }

  if (view === "intro") {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <h1 className="text-2xl font-bold">{title}</h1>
        {meta && (
          <p className="text-muted">
            {meta.subject} · {meta.question_count} question{meta.question_count === 1 ? "" : "s"} · {meta.duration_minutes} min
          </p>
        )}
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}

        <Card className="space-y-3">
          {summary?.open_attempt_id ? (
            <p className="text-sm">You have an unfinished attempt. Continue it. The timer keeps running from when you started.</p>
          ) : summary?.can_reexam ? (
            <p className="text-sm">Your teacher allowed a retake. Your new attempt will replace the result you see now.</p>
          ) : (
            <p className="text-sm">Answer every question, then submit. The timer starts when you press Start.</p>
          )}
          <Button disabled={busy} onClick={begin}>
            {busy ? "Please wait…" : summary?.open_attempt_id ? "Continue exam" : "Start exam"}
          </Button>
        </Card>
      </div>
    );
  }

  if (view === "taking") {
    const low = remaining <= 60000;
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="sticky top-0 z-10 space-y-1 rounded-xl border border-line bg-white p-3">
          <div className="flex items-center justify-between gap-3">
            <p className="truncate font-semibold">{title}</p>
            <p className={`font-display text-xl font-bold ${low ? "text-bad" : "text-ink"}`}>{clock(remaining)}</p>
          </div>
          <p className="text-xs text-muted">
            Page {page + 1} of {pageCount} · Questions {from + 1} to {to} of {questions.length} · Answered {answeredCount}/{questions.length}
          </p>
        </div>

        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}

        {pageQuestions.map((q) => (
          <Card key={q.id} className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-muted">Question {q.position}</p>
              <span className={`text-xs font-semibold ${q.selected ? "text-ok" : "text-muted"}`}>
                {q.selected ? "Answered" : "Not answered"}
              </span>
            </div>
            <p className="whitespace-pre-line font-semibold">{q.statement}</p>

            <div className="space-y-2">
              {LABELS.map((label) => {
                const picked = q.selected === label;
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={picked}
                    onClick={() => choose(q, label)}
                    className={`flex w-full min-h-[48px] items-start gap-3 rounded-lg border px-3 py-3 text-left text-sm ${
                      picked ? "border-ink bg-ink-tint" : "border-line bg-white"
                    }`}
                  >
                    <span
                      className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border text-sm font-bold ${
                        picked ? "border-ink bg-ink text-white" : "border-line text-muted"
                      }`}
                    >
                      {label}
                    </span>
                    <span className="pt-0.5">{optionOf(q, label)}</span>
                  </button>
                );
              })}
            </div>
          </Card>
        ))}

        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" disabled={page === 0} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          {!isLast ? (
            <Button className="flex-1" onClick={() => setPage(page + 1)}>Next</Button>
          ) : (
            <Button className="flex-1" disabled={busy || questions.length === 0} onClick={confirmSubmit}>
              {busy ? "Submitting…" : "Submit"}
            </Button>
          )}
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold">Jump to questions</p>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: pageCount }, (_, p) => {
              const s = p * PAGE_SIZE + 1;
              const e = Math.min((p + 1) * PAGE_SIZE, questions.length);
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  aria-pressed={p === page}
                  aria-label={`Questions ${s} to ${e}${pageAnswered(p) ? ", all answered" : ""}`}
                  className={`min-w-[64px] rounded-lg border px-3 py-2 text-sm font-semibold min-h-[44px] ${
                    p === page ? "border-ink ring-2 ring-ink" : "border-line"
                  } ${pageAnswered(p) ? "bg-ink-tint text-ink-dark" : "bg-white"}`}
                >
                  {s}-{e}
                </button>
              );
            })}
          </div>
        </div>

        {!isLast && (
          <Button variant="secondary" disabled={busy} onClick={confirmSubmit}>Submit now</Button>
        )}
      </div>
    );
  }

  if (view === "result") {
    const shown = latest ?? (submitted ? {
      attempt_id: "",
      attempt_number: 0,
      submitted_at: "",
      total: submitted.total,
      answered: submitted.answered,
      correct: submitted.correct,
      percentage: submitted.percentage,
    } : null);

    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <h1 className="text-2xl font-bold">{title}</h1>
        {notice && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-ok">{notice}</p>}
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}

        {shown && (
          <Card className="space-y-3">
            <p className="font-display text-5xl font-bold">{Math.round(shown.percentage)}%</p>
            <p className="text-sm text-muted">
              {shown.correct} of {shown.total} correct · {shown.answered} of {shown.total} answered
            </p>
            {summary?.can_reexam && (
              <p className="text-sm">Your teacher allowed a retake. A new attempt will replace these results.</p>
            )}
          </Card>
        )}

        <div className="flex flex-wrap gap-2">
          {latest && (
            <Button variant="secondary" disabled={busy} onClick={openReview}>Review answers</Button>
          )}
          {summary?.can_reexam && (
            <Button disabled={busy} onClick={begin}>Retake mock exam</Button>
          )}
          <Button variant="ghost" to="/student/mock-exams">Back to mock exams</Button>
        </div>
      </div>
    );
  }

  if (view === "review" && review) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Review: {title}</h1>
          <Button variant="secondary" onClick={() => setView("result")}>Back to result</Button>
        </div>

        {review.questions.map((x) => (
          <Card key={x.position} className="space-y-2">
            <p className="text-sm font-semibold text-muted">Question {x.position}</p>
            <p className="whitespace-pre-line font-semibold">{x.statement}</p>
            <div className="space-y-1 text-sm">
              {LABELS.map((label) => (
                <p
                  key={label}
                  className={
                    label === x.correct
                      ? "font-semibold text-ok"
                      : label === x.selected
                        ? "font-semibold text-bad"
                        : "text-muted"
                  }
                >
                  {label}. {optionOf(x, label)}
                </p>
              ))}
            </div>
            <p className="text-sm">
              Your answer: <span className="font-semibold">{x.selected ?? "not answered"}</span>
              {" · "}Correct answer: <span className="font-semibold">{x.correct}</span>
            </p>
            {x.explanation && <p className="text-sm text-muted">{x.explanation}</p>}
          </Card>
        ))}
      </div>
    );
  }

  return <Spinner label="Loading mock exam" />;
}
