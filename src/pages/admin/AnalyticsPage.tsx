import { useEffect, useMemo, useState } from "react";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import { getAnalytics, type Analytics } from "@/modules/analytics/analyticsService";

const pct = (v: number | null | undefined) => (v == null ? "—" : `${Math.round(v)}%`);

function Bar({ value, tone = "ink" }: { value: number | null; tone?: "ink" | "ok" | "bad" }) {
  const color = { ink: "bg-ink", ok: "bg-ok", bad: "bg-bad" }[tone];
  const width = value == null ? 0 : Math.max(2, Math.min(100, value));
  return (
    <div className="h-2 overflow-hidden rounded-full bg-line" aria-hidden>
      <div className={`h-full rounded-full ${color}`} style={{ width: `${width}%` }} />
    </div>
  );
}

const tone = (v: number | null): "ok" | "bad" | "ink" =>
  v == null ? "ink" : v >= 50 ? "ok" : "bad";

const monthLabel = (m: string) =>
  new Date(`${m}-01`).toLocaleDateString(undefined, { month: "short", year: "numeric" });

export default function AnalyticsPage() {
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [grade, setGrade] = useState<number | "all">("all");

  useEffect(() => {
    getAnalytics()
      .then(setData)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load analytics."))
      .finally(() => setLoading(false));
  }, []);

  const subjects = useMemo(
    () => (data?.subjects ?? []).filter((s) => grade === "all" || s.grade === grade),
    [data, grade]
  );

  if (loading) return <Spinner label="Loading analytics" />;
  if (error) return <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>;
  if (!data) return null;

  const o = data.overview;
  const hasPractice = data.monthly.some((m) => m.sessions > 0);
  const grades = [...new Set((data.subjects ?? []).map((s) => s.grade))].sort((a, b) => a - b);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Analytics</h1>
        <p className="text-muted">How students are doing in practice and examinations, from real results.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card><p className="text-sm text-muted">Students</p><p className="font-display text-3xl font-bold">{o.students}</p></Card>
        <Card><p className="text-sm text-muted">Practice sessions</p><p className="font-display text-3xl font-bold">{o.practice_sessions}</p></Card>
        <Card><p className="text-sm text-muted">Practice average</p><p className="font-display text-3xl font-bold">{pct(o.practice_average)}</p></Card>
        <Card><p className="text-sm text-muted">Exams taken</p><p className="font-display text-3xl font-bold">{o.exams_taken}</p></Card>
        <Card><p className="text-sm text-muted">Exam average</p><p className="font-display text-3xl font-bold">{pct(o.exam_average)}</p></Card>
        <Card><p className="text-sm text-muted">Exam pass rate</p><p className="font-display text-3xl font-bold">{pct(o.exam_pass_rate)}</p></Card>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Last 6 months</h2>
        {!hasPractice ? (
          <EmptyState title="No practice yet" description="Monthly activity appears once students complete practice sessions." />
        ) : (
          <Card className="space-y-3">
            {data.monthly.map((m) => (
              <div key={m.month} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold">{monthLabel(m.month)}</span>
                  <span className="text-muted">{m.sessions} session{m.sessions === 1 ? "" : "s"} · {pct(m.average)}</span>
                </div>
                <Bar value={m.average} tone={tone(m.average)} />
              </div>
            ))}
          </Card>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Subjects</h2>
          <div className="flex flex-wrap gap-2">
            {(["all", ...grades] as (number | "all")[]).map((g) => (
              <button
                key={String(g)}
                onClick={() => setGrade(g)}
                aria-pressed={grade === g}
                className={`rounded-full border px-4 py-2 text-sm font-semibold min-h-[44px] ${
                  grade === g ? "border-ink bg-ink text-white" : "border-line bg-white"
                }`}
              >
                {g === "all" ? "All grades" : `Grade ${g}`}
              </button>
            ))}
          </div>
        </div>

        {subjects.length === 0 ? (
          <EmptyState title="No subjects here" description="No subjects match this grade." />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {subjects.map((s) => (
              <Card key={s.offering_id} className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display text-lg font-bold">{s.subject}</p>
                    <p className="text-sm text-muted">Grade {s.grade}{s.stream ? ` · ${s.stream}` : ""}</p>
                  </div>
                  {s.exam_pass_rate != null && (
                    <Badge tone={s.exam_pass_rate >= 50 ? "success" : "danger"}>{pct(s.exam_pass_rate)} pass</Badge>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>Practice</span>
                    <span className="text-muted">{s.practice_sessions} session{s.practice_sessions === 1 ? "" : "s"} · {pct(s.practice_average)}</span>
                  </div>
                  <Bar value={s.practice_average} tone={tone(s.practice_average)} />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>Exams</span>
                    <span className="text-muted">{pct(s.exam_average)}</span>
                  </div>
                  <Bar value={s.exam_average} tone={tone(s.exam_average)} />
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Chapters that need attention</h2>
        <p className="text-sm text-muted">Lowest accuracy in practice. Only chapters with at least 10 answers are shown.</p>

        {data.weak_chapters.length === 0 ? (
          <EmptyState title="Not enough data yet" description="Chapters appear here once students have answered enough questions." />
        ) : (
          <div className="space-y-3">
            {data.weak_chapters.map((c, i) => (
              <Card key={`${c.subject}-${c.chapter}-${i}`} className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{c.chapter}</p>
                    <p className="text-sm text-muted">{c.subject} · Grade {c.grade} · {c.answered} answers</p>
                  </div>
                  <Badge tone={c.accuracy >= 50 ? "warning" : "danger"}>{pct(c.accuracy)}</Badge>
                </div>
                <Bar value={c.accuracy} tone={tone(c.accuracy)} />
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
