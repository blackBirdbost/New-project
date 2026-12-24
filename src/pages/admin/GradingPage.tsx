import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import {
  getGradingAttempt, gradeWritten, listPendingGrading, listResults, type GradingAttempt, type PendingItem,
} from "@/modules/results/resultsService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
const when = (iso: string) => new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

type QueueItem = PendingItem & { grade: number | null };

export default function GradingPage() {
  const [params, setParams] = useSearchParams();
  const attemptId = params.get("attempt");

  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [attempt, setAttempt] = useState<GradingAttempt | null>(null);
  const [drafts, setDrafts] = useState<Record<string, { marks: string; feedback: string }>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    try {
      const [pending, results] = await Promise.all([
        listPendingGrading(),
        listResults(null).catch(() => []),
      ]);
      const gradeOf = new Map(results.map((r) => [r.attempt_id, Number(r.grade)]));
      setQueue(pending.map((p) => ({ ...p, grade: gradeOf.get(p.attempt_id) ?? null })));
    } catch (e) {
      setError(msg(e));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAttempt = useCallback(async (id: string) => {
    setLoading(true);
    try {
      setAttempt(await getGradingAttempt(id));
    } catch (e) {
      setError(msg(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setError(null);
    if (attemptId) loadAttempt(attemptId);
    else {
      setAttempt(null);
      loadQueue();
    }
  }, [attemptId, loadAttempt, loadQueue]);

  const draft = (id: string) => drafts[id] ?? { marks: "", feedback: "" };
  const setDraft = (id: string, patch: Partial<{ marks: string; feedback: string }>) =>
    setDrafts((d) => ({ ...d, [id]: { ...draft(id), ...patch } }));

  const save = async (itemId: string, max: number) => {
    const d = draft(itemId);
    const marks = Number(d.marks);
    if (d.marks.trim() === "" || !Number.isFinite(marks) || marks < 0 || marks > max) {
      setError(`Enter marks from 0 to ${max}.`);
      return;
    }
    if (!window.confirm(`Save ${marks} out of ${max} marks? Grading cannot be changed afterwards.`)) return;
    setBusyId(itemId);
    setError(null);
    setNotice(null);
    try {
      const res = await gradeWritten(itemId, marks, d.feedback);
      await loadAttempt(attemptId!);
      setNotice(res.pending_left === 0
        ? "All written answers are graded. The result is now final."
        : `Saved. ${res.pending_left} written answer${res.pending_left === 1 ? "" : "s"} left for this student.`);
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusyId(null);
    }
  };

  if (attemptId) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <button onClick={() => { setNotice(null); setParams({}); }} className="inline-flex items-center gap-1 text-sm font-semibold text-ink">
          <ArrowLeft size={16} aria-hidden /> Grading queue
        </button>
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
        {notice && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-ok">{notice}</p>}
        {loading && !attempt && <Spinner label="Loading answers" />}
        {attempt && (
          <>
            <div>
              <h1 className="text-2xl font-bold">{attempt.student_name}</h1>
              <p className="text-muted">{attempt.student_code ?? "No student ID"} · {attempt.exam_title} · submitted {when(attempt.submitted_at)}</p>
            </div>
            {attempt.items.map((it) => (
              <Card key={it.id} className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="whitespace-pre-wrap font-semibold">{it.statement}</p>
                  <Badge tone={it.grading_status === "pending" ? "warning" : "success"}>{it.grading_status === "pending" ? "to grade" : "graded"}</Badge>
                </div>
                {it.marking_guide && (
                  <div className="rounded-lg border border-ok bg-green-50 px-3 py-2 text-sm">
                    <p className="font-semibold">Marking guide</p>
                    <p className="whitespace-pre-wrap">{it.marking_guide}</p>
                  </div>
                )}
                <div className="rounded-lg border border-line px-3 py-2 text-sm">
                  <p className="font-semibold">Student's answer</p>
                  <p className="whitespace-pre-wrap">{it.answer?.trim() ? it.answer : "No answer"}</p>
                </div>

                {it.grading_status === "pending" ? (
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold">Marks (0 to {it.marks})
                      <input type="number" min="0" max={it.marks} step="0.5" className={inputClass} value={draft(it.id).marks}
                        onChange={(e) => setDraft(it.id, { marks: e.target.value })} />
                    </label>
                    <label className="block text-sm font-semibold">Feedback for the student (optional)
                      <textarea className={inputClass} rows={2} value={draft(it.id).feedback} onChange={(e) => setDraft(it.id, { feedback: e.target.value })} />
                    </label>
                    <Button disabled={busyId === it.id} onClick={() => save(it.id, it.marks)}>Save grade</Button>
                  </div>
                ) : (
                  <div className="text-sm">
                    <p className="font-semibold">{it.marks_awarded} / {it.marks} marks</p>
                    {it.feedback && <p className="mt-1 rounded-lg bg-ink-tint px-3 py-2">{it.feedback}</p>}
                  </div>
                )}
              </Card>
            ))}
          </>
        )}
      </div>
    );
  }

  // Grade 9 first, then 10, 11, 12. Unknown grades go last.
  const grades = [...new Set(queue.map((p) => p.grade))].sort((a, b) => (a ?? 99) - (b ?? 99));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Grading queue</h1>
      <p className="text-muted">Written answers waiting for a teacher. Students see their score once all their written answers are graded.</p>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {loading && <Spinner label="Loading queue" />}
      {!loading && queue.length === 0 && <EmptyState title="Nothing to grade" description="New written answers will appear here after students submit." />}
      {grades.map((grade) => (
        <section key={grade ?? "none"} className="space-y-2">
          <h2 className="text-lg font-bold">{grade ? `Grade ${grade}` : "Grade not found"}</h2>
          <div className="grid gap-3 lg:grid-cols-2">
            {queue
              .filter((p) => p.grade === grade)
              .sort((a, b) => a.subject.localeCompare(b.subject) || a.student_name.localeCompare(b.student_name))
              .map((p) => (
                <Link key={p.attempt_id} to={`/admin/grading?attempt=${p.attempt_id}`} className="block">
                  <Card className="space-y-1 hover:border-ink">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-display text-lg font-bold">{p.student_name}</p>
                      <Badge tone="warning">{p.pending} to grade</Badge>
                    </div>
                    <p className="text-sm text-muted">{p.student_code ?? "No student ID"}</p>
                    <p className="text-sm">{p.exam_title} · {p.subject}</p>
                    <p className="text-sm text-muted">Submitted {when(p.submitted_at)}</p>
                  </Card>
                </Link>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
