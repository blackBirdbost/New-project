import { useEffect, useState } from "react";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import Recommendations from "@/modules/progress/Recommendations";
import {
  getChapterProgress, getHistory, getRecommendations, getSubjectProgress, getSummary,
  type ChapterProgress, type Level, type Recommendation, type SubjectProgress, type Summary, type YearHistory,
} from "@/modules/progress/progressService";

const tone = { strong: "success", ok: "neutral", weak: "danger", new: "warning" } as const;
const label: Record<Level, string> = { strong: "Strong", ok: "Okay", weak: "Needs work", new: "Not enough data" };
const color: Record<Level, string> = { strong: "bg-ok", ok: "bg-ink", weak: "bg-bad", new: "bg-muted" };
type ChapterFilter = "all" | "weak" | "strong";

function Bar({ value, level }: { value: number; level: Level }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-line" aria-hidden>
      <div className={`h-full rounded-full ${color[level]}`} style={{ width: `${Math.max(2, Math.min(100, value))}%` }} />
    </div>
  );
}

const pct = (v: number | null) => (v == null ? "—" : `${Math.round(v)}%`);

export default function ProgressPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [subjects, setSubjects] = useState<SubjectProgress[]>([]);
  const [chapters, setChapters] = useState<ChapterProgress[]>([]);
  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [history, setHistory] = useState<YearHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<ChapterFilter>("all");

  useEffect(() => {
    Promise.all([
      getSummary().then(setSummary),
      getSubjectProgress().then(setSubjects),
      getChapterProgress().then(setChapters),
      getRecommendations().then(setRecs),
      getHistory().then(setHistory),
    ])
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load your progress."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Loading your progress" />;
  if (error) return <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>;

  const o = summary?.overall;
  const accuracy = o && o.questions_answered > 0 ? Math.round((100 * o.questions_correct) / o.questions_answered) : null;
  const shownChapters = chapters.filter((c) => filter === "all" || c.level === filter);
  const strongSubjects = subjects.filter((s) => s.level === "strong").map((s) => s.subject);
  const weakSubjects = subjects.filter((s) => s.level === "weak").map((s) => s.subject);
  const months = summary?.monthly ?? [];
  const hasMonthly = months.some((m) => m.training_sessions > 0 || m.exams > 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Academic progress</h1>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Card><p className="text-sm text-muted">Practice sessions</p><p className="font-display text-3xl font-bold">{o?.training_sessions ?? 0}</p></Card>
        <Card><p className="text-sm text-muted">Practice average</p><p className="font-display text-3xl font-bold">{pct(o?.training_average ?? null)}</p></Card>
        <Card><p className="text-sm text-muted">Questions correct</p><p className="font-display text-3xl font-bold">{accuracy === null ? "—" : `${accuracy}%`}</p><p className="text-xs text-muted">{o?.questions_correct ?? 0} of {o?.questions_answered ?? 0}</p></Card>
        <Card><p className="text-sm text-muted">Examinations</p><p className="font-display text-3xl font-bold">{o?.exams_completed ?? 0}</p></Card>
        <Card><p className="text-sm text-muted">Exam average</p><p className="font-display text-3xl font-bold">{pct(o?.exam_average ?? null)}</p></Card>
        <Card><p className="text-sm text-muted">Certificates</p><p className="font-display text-3xl font-bold">{o?.certificates ?? 0}</p></Card>
      </div>

      {recs.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-bold">What to do next</h2>
          <Recommendations items={recs} />
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-lg font-bold">Subjects</h2>
        {(strongSubjects.length > 0 || weakSubjects.length > 0) && (
          <p className="text-sm">
            {strongSubjects.length > 0 && <span><span className="font-semibold text-ok">Strong:</span> {strongSubjects.join(", ")}. </span>}
            {weakSubjects.length > 0 && <span><span className="font-semibold text-bad">Needs work:</span> {weakSubjects.join(", ")}.</span>}
          </p>
        )}
        {subjects.length === 0 && <EmptyState title="No subjects yet" description="Your subjects will appear here." />}
        <div className="grid gap-3 lg:grid-cols-2">
          {subjects.map((s) => (
            <Card key={s.offering_id} className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <p className="font-display text-lg font-bold">{s.subject}</p>
                <Badge tone={tone[s.level]}>{label[s.level]}</Badge>
              </div>
              {s.answered > 0 && s.accuracy !== null && <Bar value={s.accuracy} level={s.level} />}
              <p className="text-sm text-muted">
                {s.answered > 0 ? `${pct(s.accuracy)} correct (${s.correct} of ${s.answered}) in ${s.sessions} session${s.sessions === 1 ? "" : "s"}` : "No practice yet"}
                {s.exams > 0 ? ` · exam average ${pct(s.exam_average)}` : ""}
              </p>
              {s.level === "new" && s.answered > 0 && <p className="text-xs text-muted">Answer at least 5 questions to see how strong this subject is.</p>}
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Chapters</h2>
          <div className="flex gap-2">
            {(["all", "weak", "strong"] as ChapterFilter[]).map((f) => (
              <button key={f} onClick={() => setFilter(f)}
                className={`rounded-full border px-4 py-2 text-sm font-semibold capitalize min-h-[44px] ${filter === f ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>
                {f}
              </button>
            ))}
          </div>
        </div>
        {chapters.length === 0 && <p className="text-sm text-muted">Practice a chapter to see how you are doing in it.</p>}
        {chapters.length > 0 && shownChapters.length === 0 && <p className="text-sm text-muted">No {filter} chapters yet.</p>}
        <div className="grid gap-3 lg:grid-cols-2">
          {shownChapters.map((c) => (
            <Card key={c.chapter_id} className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{c.chapter}</p>
                  <p className="text-sm text-muted">{c.subject}</p>
                </div>
                <Badge tone={tone[c.level]}>{label[c.level]}</Badge>
              </div>
              <Bar value={c.accuracy} level={c.level} />
              <p className="text-sm text-muted">{pct(c.accuracy)} correct ({c.correct} of {c.answered})</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold">Last 6 months</h2>
        {!hasMonthly ? (
          <p className="text-sm text-muted">Your monthly performance will appear after you practice or take an examination.</p>
        ) : (
          <Card className="space-y-3">
            {months.map((m) => (
              <div key={m.month} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold">{new Date(`${m.month}-01`).toLocaleDateString(undefined, { month: "long", year: "numeric" })}</span>
                  <span className="text-muted">{m.training_sessions} practice · {m.exams} exam{m.exams === 1 ? "" : "s"}</span>
                </div>
                {m.training_average !== null && (
                  <div className="space-y-0.5">
                    <Bar value={m.training_average} level="ok" />
                    <p className="text-xs text-muted">Practice average {pct(m.training_average)}</p>
                  </div>
                )}
                {m.exam_average !== null && (
                  <div className="space-y-0.5">
                    <Bar value={m.exam_average} level="strong" />
                    <p className="text-xs text-muted">Exam average {pct(m.exam_average)}</p>
                  </div>
                )}
              </div>
            ))}
          </Card>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold">Academic history</h2>
        {history.length === 0 && <p className="text-sm text-muted">Your school years will be listed here.</p>}
        <div className="grid gap-3 lg:grid-cols-2">
          {history.map((h) => (
            <Card key={`${h.academic_year}-${h.grade}`} className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-lg font-bold">Grade {h.grade}{h.stream ? ` · ${h.stream}` : ""}</p>
                  <p className="text-sm text-muted">{h.academic_year}</p>
                </div>
                {h.is_current && <Badge tone="success">current</Badge>}
              </div>
              <p className="text-sm">
                {h.practice_sessions} practice session{h.practice_sessions === 1 ? "" : "s"} ({pct(h.practice_average)}) · {h.exams_completed} exam{h.exams_completed === 1 ? "" : "s"} ({pct(h.exam_average)}) · {h.certificates} certificate{h.certificates === 1 ? "" : "s"}
              </p>
              {h.subjects.length > 0 && <p className="text-sm text-muted">{h.subjects.join(", ")}</p>}
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
