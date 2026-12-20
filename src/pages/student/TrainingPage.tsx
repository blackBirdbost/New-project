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
const modes = Object.keys(modeInfo) as TrainingMode[];
const allTypes = Object.keys(tTypeLabels) as TType[];

export default function TrainingPage() {
  const [subjects, setSubjects] = useState<MySubject[]>([]);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [params] = useSearchParams();
  const startMode = params.get("mode");
  const [mode, setMode] = useState<TrainingMode>(modes.includes(startMode as TrainingMode) ? (startMode as TrainingMode) : "chapter");
  const [offeringId, setOfferingId] = useState(params.get("offering") ?? "");
  const [chapterId, setChapterId] = useState(params.get("chapter") ?? "");

  const [count, setCount] = useState(10);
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
  const needsSubject = mode === "chapter" || mode === "subject" || mode === "full_revision";
  const showSubject = needsSubject || mode === "weak" || mode === "custom";
  const showChapter = mode === "chapter" || mode === "custom";
  const showCount = mode !== "full_revision";

  const pickMode = (m: TrainingMode) => {
    setMode(m);
    setChapterId("");
    setError(null);
  };

  const toggleType = (t: TType) =>
    setTypes((cur) => (cur.includes(t) ? (cur.length > 1 ? cur.filter((x) => x !== t) : cur) : [...cur, t]));

  const start = async () => {
    setError(null);
    if (needsSubject && !offeringId) return setError("Choose a subject.");
    if (mode === "chapter" && !chapterId) return setError("Choose a chapter.");
    setBusy(true);
    try {
      setRun(await startTraining({
        mode,
        offeringId: showSubject && offeringId ? offeringId : null,
        chapterId: showChapter && chapterId ? chapterId : null,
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
      <h1 className="text-2xl font-bold">Training center</h1>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {loading && <Spinner label="Loading" />}

      <section className="space-y-2">
        <h2 className="text-lg font-bold">1. Choose a mode</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {modes.map((m) => (
            <button key={m} onClick={() => pickMode(m)} aria-pressed={mode === m}
              className={`rounded-xl border p-3 text-left ${mode === m ? "border-ink bg-ink-tint" : "border-line bg-white"}`}>
              <p className="font-semibold">{modeInfo[m].label}</p>
              <p className="text-sm text-muted">{modeInfo[m].text}</p>
            </button>
          ))}
        </div>
      </section>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">2. Set it up</h2>
        {showSubject && (
          <label className="block text-sm font-semibold">Subject{mode === "weak" || mode === "custom" ? " (optional)" : ""}
            <select className={inputClass} value={offeringId} onChange={(e) => { setOfferingId(e.target.value); setChapterId(""); }}>
              <option value="">{needsSubject ? "Select a subject" : "All my subjects"}</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
        )}
        {showChapter && (
          <label className="block text-sm font-semibold">Chapter{mode === "custom" ? " (optional)" : ""}
            <select className={inputClass} value={chapterId} disabled={!subject} onChange={(e) => setChapterId(e.target.value)}>
              <option value="">{mode === "custom" ? "All chapters" : "Select a chapter"}</option>
              {subject?.chapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </label>
        )}
        <div className="grid grid-cols-2 gap-3">
          {showCount && (
            <label className="block text-sm font-semibold">Questions
              <select className={inputClass} value={count} onChange={(e) => setCount(Number(e.target.value))}>
                {[5, 10, 20, 30, 50].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          )}
          <label className="block text-sm font-semibold">Difficulty
            <select className={inputClass} value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              <option value="">Any</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </label>
        </div>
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
        <Button className="w-full" disabled={busy} onClick={start}>{busy ? "Preparing" : "Start practice"}</Button>
      </Card>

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
