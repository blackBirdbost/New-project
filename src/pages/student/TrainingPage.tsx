import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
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
  "w-full rounded-full border-2 border-mint-dark bg-white px-5 py-3.5 text-base text-forest-ink focus:border-forest focus:outline-none disabled:opacity-60";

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
    <div className="rounded-[32px] bg-mint-bg p-5 font-lexend text-forest-ink sm:p-7">
      <h1 className="text-3xl font-bold">Practice</h1>

      <div className="mt-6 space-y-5">
        {error && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-bad">{error}</p>}
        {loading && <p className="text-sm text-forest-muted">Loading subjects…</p>}

        <label className="block space-y-2">
          <span className="text-base font-bold">Subject</span>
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
          <span className="text-base font-bold">Chapter</span>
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
            <p className="text-base font-bold">How many questions?</p>
            <div className="grid grid-cols-5 gap-2">
              {counts.map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={count === n}
                  onClick={() => setCount(n)}
                  className={`aspect-square rounded-full border-2 text-lg font-bold transition ${
                    count === n
                      ? "border-forest-deep bg-forest-deep text-sun"
                      : "border-forest-deep bg-white text-forest-ink"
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
          className="w-full rounded-full bg-forest py-4 text-lg font-bold text-white transition hover:bg-forest-deep disabled:opacity-60"
        >
          {busy ? "Preparing…" : "Start practice"}
        </button>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => start("random")}
            className="rounded-[28px] bg-mint p-5 text-left transition hover:brightness-95 disabled:opacity-60"
          >
            <p className="text-lg font-bold text-forest-ink">Random mix</p>
            <p className="mt-1 text-sm text-forest-muted">All your subjects</p>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => start("weak")}
            className={`rounded-[28px] bg-sun-soft p-5 text-left transition hover:brightness-95 disabled:opacity-60 ${
              suggested === "weak" ? "ring-4 ring-forest" : ""
            }`}
          >
            <p className="text-lg font-bold text-forest-ink">My weak questions</p>
            <p className="mt-1 text-sm text-forest-muted">Ones you got wrong</p>
          </button>
        </div>

        <div>
          <button
            type="button"
            onClick={() => setShowMore((v) => !v)}
            aria-expanded={showMore}
            className="text-sm font-semibold text-forest underline underline-offset-4"
          >
            {showMore ? "Hide options" : "More options"}
          </button>

          {showMore && (
            <div className="mt-4 space-y-4 rounded-[24px] bg-white p-5">
              <label className="block space-y-2">
                <span className="text-sm font-bold">Difficulty</span>
                <select className={field} value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                  <option value="">Any</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </label>

              <fieldset className="space-y-2">
                <legend className="text-sm font-bold">Question types</legend>
                {allTypes.map((t) => (
                  <label key={t} className="flex items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      className="h-5 w-5 accent-forest"
                      checked={types.includes(t)}
                      onChange={() => toggleType(t)}
                    />
                    {tTypeLabels[t]}
                  </label>
                ))}
              </fieldset>

              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 h-5 w-5 accent-forest"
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

        <p className="text-center text-xs text-forest-muted">
          Your result appears when you submit. It is not kept on this page after you leave.
        </p>
      </div>
    </div>
  );
}
