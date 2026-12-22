import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronDown, Play, Shuffle, Target } from "lucide-react";
import { listMySubjects, type MySubject } from "@/modules/academics/academicsService";
import TrainingResult from "@/modules/training/TrainingResult";
import TrainingRunner from "@/modules/training/TrainingRunner";
import {
  startTraining, submitTraining, tTypeLabels,
  type AnswerValue, type Review, type StartResult, type TrainingMode, type TType,
} from "@/modules/training/trainingService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
const allTypes = Object.keys(tTypeLabels) as TType[];
const counts = [5, 10, 20, 30, 50];

const field =
  "h-14 w-full rounded-xl border border-line bg-white px-4 text-base text-ink focus:border-ink focus:outline-none disabled:bg-page disabled:text-muted";

export default function TrainingPage() {
  const [params] = useSearchParams();
  const suggested = params.get("mode");

  const [subjects, setSubjects] = useState<MySubject[]>([]);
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

  // Only the current session lives here. Leaving the page clears it.
  const [run, setRun] = useState<StartResult | null>(null);
  const [review, setReview] = useState<Review | null>(null);

  useEffect(() => {
    listMySubjects()
      .then(setSubjects)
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
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  if (run) return <TrainingRunner data={run} busy={busy} onSubmit={submit} onCancel={() => setRun(null)} />;
  if (review) return <TrainingResult review={review} onClose={() => setReview(null)} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-ink">Practice</h1>
        <p className="mt-2 text-muted">Customize your training session by subject, chapter, and question count.</p>
      </div>

      {error && <p role="alert" className="rounded-2xl bg-brand-tint px-4 py-3 text-sm text-brand">{error}</p>}
      {loading && <p className="text-sm text-muted">Loading subjects…</p>}

      {/* Practice form */}
      <div className="space-y-5 rounded-2xl border border-line bg-white p-5 sm:p-6">
        <label className="block space-y-2">
          <span className="text-base font-bold text-ink">Subject</span>
          <select
            className={field}
            value={offeringId}
            onChange={(e) => { setOfferingId(e.target.value); setChapterId(""); }}
          >
            <option value="">Choose a subject</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>

        <label className="block space-y-2">
          <span className="text-base font-bold text-ink">Chapter</span>
          <select
            className={field}
            value={chapterId}
            disabled={!subject || revision}
            onChange={(e) => setChapterId(e.target.value)}
          >
            <option value="">All chapters</option>
            {subject?.chapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </label>

        {!revision && (
          <div className="space-y-3">
            <p className="text-base font-bold text-ink">How many questions?</p>
            <div className="grid grid-cols-5 gap-2">
              {counts.map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={count === n}
                  onClick={() => setCount(n)}
                  className={`h-14 rounded-xl border text-lg font-bold transition ${
                    count === n ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:border-ink"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={() => start("subject")}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand text-lg font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
        >
          <Play size={18} className="fill-current" aria-hidden />
          {busy ? "Preparing…" : "Start practice"}
        </button>

        <div>
          <button
            type="button"
            onClick={() => setShowMore((v) => !v)}
            aria-expanded={showMore}
            className="inline-flex items-center gap-1 text-base font-semibold text-brand"
          >
            More options
            <ChevronDown size={18} aria-hidden className={`transition ${showMore ? "rotate-180" : ""}`} />
          </button>

          {showMore && (
            <div className="mt-4 space-y-4 rounded-xl border border-line bg-page p-4">
              <label className="block space-y-2">
                <span className="text-sm font-bold text-ink">Difficulty</span>
                <select className={field} value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                  <option value="">Any</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </label>

              <fieldset className="space-y-2">
                <legend className="text-sm font-bold text-ink">Question types</legend>
                {allTypes.map((t) => (
                  <label key={t} className="flex items-center gap-3 text-sm text-ink">
                    <input
                      type="checkbox"
                      className="h-5 w-5 accent-brand"
                      checked={types.includes(t)}
                      onChange={() => toggleType(t)}
                    />
                    {tTypeLabels[t]}
                  </label>
                ))}
              </fieldset>

              <label className="flex items-start gap-3 text-sm text-ink">
                <input
                  type="checkbox"
                  className="mt-0.5 h-5 w-5 accent-brand"
                  checked={revision}
                  onChange={(e) => {
                    setRevision(e.target.checked);
                    if (e.target.checked) setChapterId("");
                  }}
                />
                <span>Go through every question of the subject in order (up to 100)</span>
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Quick start */}
      <div className="space-y-4">
        <button
          type="button"
          disabled={busy}
          onClick={() => start("random")}
          className="flex w-full flex-col items-start gap-3 rounded-2xl border border-line bg-white p-5 text-left transition hover:border-ink disabled:opacity-60"
        >
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-page text-ink">
            <Shuffle size={20} aria-hidden />
          </span>
          <span>
            <span className="block text-lg font-bold text-ink">Random mix</span>
            <span className="block text-sm text-muted">Questions from all your subjects</span>
          </span>
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => start("weak")}
          className={`flex w-full flex-col items-start gap-3 rounded-2xl border bg-white p-5 text-left transition hover:border-brand disabled:opacity-60 ${
            suggested === "weak" ? "border-brand" : "border-line"
          }`}
        >
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-tint text-brand">
            <Target size={20} aria-hidden />
          </span>
          <span>
            <span className="block text-lg font-bold text-ink">My weak questions</span>
            <span className="block text-sm text-muted">Ones you got wrong before</span>
          </span>
        </button>
      </div>

      <p className="text-center text-xs text-muted">
        Your result appears when you submit. It is not kept on this page after you leave.
      </p>
    </div>
  );
}
