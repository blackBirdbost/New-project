import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import { listOfferings, type Offering } from "@/modules/academics/academicsService";
import {
  countAttempts, examSubjectLabel, examTypeLabels, getExam, getExamQuestionIds, listPool, one, pickExamQuestions,
  releaseLabels, releaseResults, saveExam, setExamQuestions,
  type ExamPayload, type ExamRow, type ExamType, type PoolQuestion, type ResultsRelease,
} from "@/modules/examinations/examService";
import type { QStatus } from "@/modules/questions/questionService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
const pad = (n: number) => String(n).padStart(2, "0");
const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

interface FormState {
  title: string; description: string; examType: ExamType; duration: string; pass: string; maxAttempts: string;
  startsAt: string; endsAt: string; randQ: boolean; randO: boolean; release: ResultsRelease; cert: boolean;
}
const emptyForm: FormState = {
  title: "", description: "", examType: "chapter", duration: "60", pass: "50", maxAttempts: "1",
  startsAt: "", endsAt: "", randQ: false, randO: false, release: "immediate", cert: false,
};

export default function ExamFormPage() {
  const { examId } = useParams();
  const isNew = !examId;
  const navigate = useNavigate();

  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [offeringId, setOfferingId] = useState("");
  const [exam, setExam] = useState<ExamRow | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [savedCount, setSavedCount] = useState(0);
  const [pool, setPool] = useState<PoolQuestion[]>([]);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [f, setF] = useState<FormState>(emptyForm);
  const [loading, setLoading] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [pickChapters, setPickChapters] = useState<Set<string>>(new Set());
  const [pickCount, setPickCount] = useState("10");
  const [pickDiff, setPickDiff] = useState("");
  const [pickWritten, setPickWritten] = useState(true);

  const patch = (p: Partial<FormState>) => setF((prev) => ({ ...prev, ...p }));
  const locked = attempts > 0;

  const load = useCallback(async () => {
    if (!examId) return;
    try {
      const e = await getExam(examId);
      if (!e) {
        setError("Examination not found.");
        return;
      }
      setExam(e);
      setOfferingId(e.offering_id);
      setF({
        title: e.title, description: e.description ?? "", examType: e.exam_type,
        duration: String(e.duration_minutes), pass: String(e.pass_percentage), maxAttempts: String(e.max_attempts),
        startsAt: toLocalInput(e.starts_at), endsAt: toLocalInput(e.ends_at),
        randQ: e.randomize_questions, randO: e.randomize_options, release: e.results_release, cert: e.certificate_eligible,
      });
      const [count, ids, questions] = await Promise.all([countAttempts(examId), getExamQuestionIds(examId), listPool(e.offering_id)]);
      setAttempts(count);
      setSavedCount(ids.length);
      setPool(questions);
      setSel(new Set(ids));
    } catch (err) {
      setError(msg(err));
    } finally {
      setLoading(false);
    }
  }, [examId]);

  useEffect(() => {
    if (isNew) listOfferings().then(setOfferings).catch((e) => setError(msg(e)));
    else load();
  }, [isNew, load]);

  const groups = useMemo(() => {
    const m = new Map<string, { title: string; order: number; items: PoolQuestion[] }>();
    pool.forEach((q) => {
      const c = one(q.chapters);
      const g = m.get(q.chapter_id) ?? { title: c?.title ?? "Chapter", order: c?.sort_order ?? 0, items: [] };
      g.items.push(q);
      m.set(q.chapter_id, g);
    });
    return [...m.entries()].sort((a, b) => a[1].order - b[1].order);
  }, [pool]);

  const selectedMarks = pool.filter((q) => sel.has(q.id)).reduce((t, q) => t + q.marks, 0);
  const offeringGroups = useMemo(() => {
    const m = new Map<string, Offering[]>();
    offerings.forEach((o) => {
      const key = `Grade ${o.grade} · ${o.stream ?? "Common"}`;
      m.set(key, [...(m.get(key) ?? []), o]);
    });
    return [...m.entries()];
  }, [offerings]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await fn();
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const buildPayload = (status: QStatus): { payload: ExamPayload } | { error: string } => {
    if (!f.title.trim()) return { error: "Write the examination title." };
    if (!offeringId) return { error: "Choose a subject." };
    const duration = Number(f.duration);
    if (!Number.isInteger(duration) || duration < 1 || duration > 300) return { error: "Duration must be 1 to 300 minutes." };
    const pass = Number(f.pass);
    if (!(pass >= 0 && pass <= 100)) return { error: "The pass mark must be between 0 and 100." };
    const maxAttempts = Number(f.maxAttempts);
    if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 10) return { error: "Attempts must be 1 to 10." };
    const start = new Date(f.startsAt);
    const end = new Date(f.endsAt);
    if (!f.startsAt || !f.endsAt || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return { error: "Set the start and end date and time." };
    if (end <= start) return { error: "The end time must be after the start time." };
    return {
      payload: {
        title: f.title.trim(), description: f.description.trim(), offering_id: offeringId, exam_type: f.examType,
        duration_minutes: duration, pass_percentage: pass, max_attempts: maxAttempts,
        starts_at: start.toISOString(), ends_at: end.toISOString(),
        randomize_questions: f.randQ, randomize_options: f.randO, results_release: f.release,
        certificate_eligible: f.cert, status,
      },
    };
  };

  const saveDetails = () => {
    const built = buildPayload(exam?.status ?? "draft");
    if ("error" in built) return setError(built.error);
    run(async () => {
      const id = await saveExam(examId ?? null, built.payload);
      if (isNew) {
        navigate(`/admin/examinations/${id}`, { replace: true });
      } else {
        await load();
        setNotice("Saved.");
      }
    });
  };

  const changeStatus = (next: QStatus) => {
    if (next === "published" && savedCount === 0) return setError("Save at least one question before publishing.");
    if (next === "archived" && !window.confirm("Archive this examination? Students will no longer see it.")) return;
    const built = buildPayload(next);
    if ("error" in built) return setError(built.error);
    run(async () => {
      await saveExam(examId ?? null, built.payload);
      await load();
      setNotice(next === "published" ? "Published. Students in this grade and stream can now see it." : "Updated.");
    });
  };

  const toggleQuestion = (id: string) =>
    setSel((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const saveSelection = () =>
    run(async () => {
      await setExamQuestions(examId!, pool.filter((q) => sel.has(q.id)).map((q) => q.id));
      await load();
      setNotice("Questions saved.");
    });

  const pickRandom = () => {
    const chapters = pickChapters.size > 0 ? [...pickChapters] : groups.map(([id]) => id);
    run(async () => {
      const n = await pickExamQuestions(examId!, chapters, Number(pickCount) || 10, pickDiff, pickWritten);
      await load();
      setNotice(`${n} questions were picked at random.`);
    });
  };

  const toggleRelease = () =>
    run(async () => {
      await releaseResults(examId!, !exam!.results_released);
      await load();
    });

  if (loading) return <Spinner label="Loading examination" />;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link to="/admin/examinations" className="inline-flex items-center gap-1 text-sm font-semibold text-ink">
        <ArrowLeft size={16} aria-hidden /> Examinations
      </Link>
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold">{isNew ? "New examination" : "Examination"}</h1>
        {exam && <Badge tone={exam.status === "published" ? "success" : exam.status === "archived" ? "danger" : "warning"}>{exam.status}</Badge>}
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-ok">{notice}</p>}
      {locked && <p className="rounded-lg bg-marker/40 px-3 py-2 text-sm">{attempts} attempt{attempts === 1 ? "" : "s"} started. Questions, duration, pass mark and randomization are now locked so history stays fair.</p>}

      <Card className="space-y-4">
        <h2 className="text-lg font-bold">Details</h2>
        {isNew ? (
          <label className="block text-sm font-semibold">Subject
            <select className={inputClass} value={offeringId} onChange={(e) => setOfferingId(e.target.value)}>
              <option value="">Select a subject</option>
              {offeringGroups.map(([g, list]) => (
                <optgroup key={g} label={g}>{list.map((o) => <option key={o.id} value={o.id}>{o.subjectName}</option>)}</optgroup>
              ))}
            </select>
          </label>
        ) : (
          exam && <p className="text-sm text-muted">{examSubjectLabel(exam)}</p>
        )}

        <label className="block text-sm font-semibold">Title
          <input className={inputClass} value={f.title} onChange={(e) => patch({ title: e.target.value })} />
        </label>
        <label className="block text-sm font-semibold">Description (optional)
          <textarea className={inputClass} rows={2} value={f.description} onChange={(e) => patch({ description: e.target.value })} />
        </label>
        <label className="block text-sm font-semibold">Type
          <select className={inputClass} value={f.examType} onChange={(e) => patch({ examType: e.target.value as ExamType })}>
            {(Object.keys(examTypeLabels) as ExamType[]).map((t) => <option key={t} value={t}>{examTypeLabels[t]}</option>)}
          </select>
        </label>

        <div className="grid grid-cols-3 gap-3">
          <label className="block text-sm font-semibold">Minutes
            <input type="number" min="1" max="300" className={inputClass} disabled={locked} value={f.duration} onChange={(e) => patch({ duration: e.target.value })} />
          </label>
          <label className="block text-sm font-semibold">Pass %
            <input type="number" min="0" max="100" className={inputClass} disabled={locked} value={f.pass} onChange={(e) => patch({ pass: e.target.value })} />
          </label>
          <label className="block text-sm font-semibold">Attempts
            <input type="number" min="1" max="10" className={inputClass} value={f.maxAttempts} onChange={(e) => patch({ maxAttempts: e.target.value })} />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-semibold">Opens
            <input type="datetime-local" className={inputClass} value={f.startsAt} onChange={(e) => patch({ startsAt: e.target.value })} />
          </label>
          <label className="block text-sm font-semibold">Closes
            <input type="datetime-local" className={inputClass} value={f.endsAt} onChange={(e) => patch({ endsAt: e.target.value })} />
          </label>
        </div>
        <p className="text-sm text-muted">A student's own timer is the duration, but it never runs past the closing time.</p>

        <label className="block text-sm font-semibold">Release results
          <select className={inputClass} value={f.release} onChange={(e) => patch({ release: e.target.value as ResultsRelease })}>
            {(Object.keys(releaseLabels) as ResultsRelease[]).map((r) => <option key={r} value={r}>{releaseLabels[r]}</option>)}
          </select>
        </label>

        <div className="space-y-2 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5" disabled={locked} checked={f.randQ} onChange={(e) => patch({ randQ: e.target.checked })} /> Randomize question order</label>
          <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5" disabled={locked} checked={f.randO} onChange={(e) => patch({ randO: e.target.checked })} /> Randomize answer options</label>
          <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={f.cert} onChange={(e) => patch({ cert: e.target.checked })} /> Eligible for a certificate</label>
        </div>

        <Button disabled={busy} onClick={saveDetails}>{isNew ? "Create examination" : "Save details"}</Button>
      </Card>

      {!isNew && exam && (
        <>
          <Card className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-bold">Questions</h2>
              <p className="text-sm text-muted">{savedCount} saved · {exam.total_marks} marks</p>
            </div>

            {groups.length === 0 ? (
              <p className="text-sm text-muted">This subject has no published questions yet. Add or import questions first.</p>
            ) : (
              <>
                <details className="rounded-lg border border-line p-3">
                  <summary className="cursor-pointer text-sm font-semibold">Pick questions at random</summary>
                  <div className="mt-3 space-y-3">
                    <fieldset className="space-y-1">
                      <legend className="text-sm font-semibold">From these chapters (none ticked means all)</legend>
                      {groups.map(([id, g]) => (
                        <label key={id} className="flex items-center gap-2 text-sm">
                          <input type="checkbox" className="h-5 w-5" disabled={locked} checked={pickChapters.has(id)}
                            onChange={() => setPickChapters((cur) => { const n = new Set(cur); if (n.has(id)) n.delete(id); else n.add(id); return n; })} />
                          {g.title} ({g.items.length})
                        </label>
                      ))}
                    </fieldset>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block text-sm font-semibold">How many
                        <input type="number" min="1" max="200" className={inputClass} value={pickCount} onChange={(e) => setPickCount(e.target.value)} />
                      </label>
                      <label className="block text-sm font-semibold">Difficulty
                        <select className={inputClass} value={pickDiff} onChange={(e) => setPickDiff(e.target.value)}>
                          <option value="">Any</option>
                          <option value="easy">Easy</option>
                          <option value="medium">Medium</option>
                          <option value="hard">Hard</option>
                        </select>
                      </label>
                    </div>
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={pickWritten} onChange={(e) => setPickWritten(e.target.checked)} /> Include written questions</label>
                    <Button variant="secondary" disabled={busy || locked} onClick={pickRandom}>Pick and save</Button>
                  </div>
                </details>

                <div className="space-y-4">
                  <p className="text-sm font-semibold">Or choose by hand ({sel.size} selected · {selectedMarks} marks)</p>
                  {groups.map(([id, g]) => (
                    <div key={id} className="space-y-1">
                      <p className="font-semibold">{g.title}</p>
                      {g.items.map((q) => (
                        <label key={q.id} className="flex items-start gap-2 rounded-lg border border-line p-2 text-sm">
                          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" disabled={locked} checked={sel.has(q.id)} onChange={() => toggleQuestion(q.id)} />
                          <span className="min-w-0">
                            <span className="line-clamp-2 block">{q.statement}</span>
                            <span className="text-muted">{q.question_type} · {q.difficulty} · {q.marks} mark{q.marks === 1 ? "" : "s"}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  ))}
                  <div className="flex flex-wrap gap-2">
                    <Button disabled={busy || locked} onClick={saveSelection}>Save selection</Button>
                    <Button variant="secondary" disabled={locked} onClick={() => setSel(new Set())}>Clear</Button>
                  </div>
                </div>
              </>
            )}
          </Card>

          <Card className="space-y-3">
            <h2 className="text-lg font-bold">Publishing and results</h2>
            <div className="flex flex-wrap gap-2">
              {exam.status !== "published" && exam.status !== "archived" && <Button disabled={busy} onClick={() => changeStatus("published")}>Publish</Button>}
              {exam.status === "published" && <Button variant="secondary" disabled={busy} onClick={() => changeStatus("draft")}>Unpublish</Button>}
              {exam.status !== "archived" && <Button variant="ghost" disabled={busy} onClick={() => changeStatus("archived")}>Archive</Button>}
              {exam.status === "archived" && <Button variant="ghost" disabled={busy} onClick={() => changeStatus("draft")}>Restore as draft</Button>}
            </div>
            {exam.results_release === "manual" && (
              <div className="space-y-1">
                <p className="text-sm">Results are {exam.results_released ? "released to students" : "hidden from students"}.</p>
                <Button variant="secondary" disabled={busy} onClick={toggleRelease}>{exam.results_released ? "Hide results" : "Release results"}</Button>
              </div>
            )}
            <p className="text-sm text-muted">Attempts so far: {attempts}</p>
          </Card>
        </>
      )}
    </div>
  );
}
