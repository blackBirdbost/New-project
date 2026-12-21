import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import { listMySubjects, type MySubject } from "@/modules/academics/academicsService";
import TrainingResult from "@/modules/training/TrainingResult";
import TrainingRunner from "@/modules/training/TrainingRunner";
import {
  getReview, historyChapter, historyTitle, listHistory, modeInfo, startTraining, submitTraining, tTypeLabels,
  type AnswerValue, type HistoryRow, type Review, type StartResult, type TrainingMode, type TType,
} from "@/modules/training/trainingService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
const allTypes = Object.keys(tTypeLabels) as TType[];
const counts = [5, 10, 20, 30, 50];

export default function TrainingPage() {
  const [params] = useSearchParams();
  const suggested = params.get("mode");

  const [subjects, setSubjects] = useState<MySubject[]>([]);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [offeringId, setOfferingId] = useState(params.get("offering") ?? "");
  const [chapterId, setChapterId] = useState(params.get("chapter") ?? "");
  const [count, setCount] = useState(10);
  const [showMore, setShowMore] = useState(suggested === "full_revision");
  const [revision, setRevision] = useState(suggested === "full_revision");
  const [difficulty, setDifficulty] = useState("");
  const [types, setTypes] = useState<TType[]>(allTypes);

  const [run, setRun] = useState<StartResult | null>(null);
  const [review, setReview] = useState<Review | null>(null);

  const loadHistory = () => listHistory().then(setHistory).catch((e) => setError(msg(e)));

  useEffect(() => {
    Promise.all([listMySubjects().then(setSubjects), loadHistory()])
      .catch((e) => setError(msg(e)))
      .finally(() => setLoading(false));
  }, []);

  const subject = subjects.find((s) => s.id === offeringId);

  const toggleType = (t: TType) =>
    setTypes((cur) => (cur.includes(t) ? (cur.length > 1 ? cur.filter((x) => x !== t) : cur) : [...cur, t]));

  const start = async (kind: "subject" | "random" | "weak") => {
    setError(null);
    if (kind === "subject" && !offeringId) {
      setError("Choose a subject first.");
      return;
    }
    let mode: TrainingMode = kind;
    if (kind === "subject") mode = revision ? "full_revision" : chapterId ? "chapter" : "subject";
    setBusy(true);
    try {
      setRun(await startTraining({
        mode,
        offeringId: kind === "subject" ? offeringId : null,
        chapterId: kind === "subject" && chapterId ? chapterId : null,
        count, difficulty, types,
      }));
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = async (answers: Record<string, AnswerValue>) => {
    if (!run) return;
    setBusy(true);
    setError(null);
    try {
      setReview(await submitTraining(run.session_id, answers));
      setRun(null);
      loadHistory();
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const openReview = async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      setReview(await getReview(id));
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  if (run) return <TrainingRunner data={run} busy={busy} onSubmit={submit} onCancel={() => setRun(null)} />;
  if (review) return <TrainingResult review={review} onClose={() => setReview(null)} />;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold">Practice</h1>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {loading && <Spinner label="Loading" />}

      <Card className="space-y-4">
        <label className="block text-sm font-semibold">Subject
          <select className={inputClass} value={offeringId} onChange={(e) => { setOfferingId(e.target.value); setChapterId(""); }}>
            <option value="">Choose a subject</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>

        <label className="block text-sm font-semibold">Chapter
          <select className={inputClass} value={chapterId} disabled={!subject || revision} onChange={(e) => setChapterId(e.target.value)}>
            <option value="">All chapters</option>
            {subject?.chapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </label>

        {!revision && (
          <div>
            <p className="text-sm font-semibold">How many questions?</p>
            <div className="mt-1 grid grid-cols-5 gap-2">
              {counts.map((n) => (
                <button key={n} aria-pressed={count === n} onClick={() => setCount(n)}
                  className={`rounded-lg border py-2.5 font-semibold min-h-[44px] ${count === n ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>
                  {n}
                </button>
              ))}
            </div>
          </div>
        )}

        <Button className="w-full" disabled={busy} onClick={() => start("subject")}>{busy ? "Preparing" : "Start practice"}</Button>

        <button onClick={() => setShowMore((v) => !v)} aria-expanded={showMore} className="min-h-[44px] text-sm font-semibold text-ink">
          {showMore ? "Hide more options" : "More options"}
        </button>

        {showMore && (
          <div className="space-y-3 rounded-lg border border-line p-3">
            <label className="block text-sm font-semibold">Difficulty
              <select className={inputClass} value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                <option value="">Any</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </label>
            <fieldset>
              <legend className="text-sm font-semibold">Question types</legend>
              <div className="mt-1 flex flex-wrap gap-3">
                {allTypes.map((t) => (
                  <label key={t} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" className="h-5 w-5" checked={types.includes(t)} onChange={() => toggleType(t)} /> {tTypeLabels[t]}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-0.5 h-5 w-5" checked={revision} onChange={(e) => { setRevision(e.target.checked); if (e.target.checked) setChapterId(""); }} />
              <span>Go through every question of the subject in order (up to 100)</span>
            </label>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <button disabled={busy} onClick={() => start("random")} className="rounded-xl border border-line bg-white p-4 text-left min-h-[88px]">
          <p className="font-display text-lg font-bold">Random mix</p>
          <p className="text-sm text-muted">Questions from all your subjects</p>
        </button>
        <button disabled={busy} onClick={() => start("weak")}
          className={`rounded-xl border p-4 text-left min-h-[88px] ${suggested === "weak" ? "border-ink bg-ink-tint ring-2 ring-ink" : "border-line bg-white"}`}>
          <p className="font-display text-lg font-bold">My weak questions</p>
          <p className="text-sm text-muted">{suggested === "weak" ? "Suggested for you" : "Ones you got wrong before"}</p>
        </button>
      </div>

      <section className="space-y-2">
        <h2 className="text-lg font-bold">Recent sessions</h2>
        {history.length === 0 && !loading && <p className="text-sm text-muted">No practice sessions yet.</p>}
        {history.map((h) => (
          <Card key={h.id} className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-semibold">{historyTitle(h)}{historyChapter(h) ? ` · ${historyChapter(h)}` : ""}</p>
              <p className="text-sm text-muted">
                {modeInfo[h.mode].label} · {h.completed_at ? new Date(h.completed_at).toLocaleDateString() : ""} · {h.correct}/{h.total_questions} correct
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={h.percentage >= 50 ? "success" : "danger"}>{Math.round(h.percentage)}%</Badge>
              <Button variant="secondary" disabled={busy} onClick={() => openReview(h.id)}>Review</Button>
            </div>
          </Card>
        ))}
      </section>
    </div>
  );
}
