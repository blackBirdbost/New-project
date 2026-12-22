import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Recommendations from "@/modules/progress/Recommendations";
import { getRecommendations, getSummary, type Recommendation, type Summary } from "@/modules/progress/progressService";
import { getMyProfile, photoUrl, type MyPlacement, type MyProfile } from "@/modules/profile/profileService";
import { historyChapter, historyTitle, listHistory, modeInfo, type HistoryRow } from "@/modules/training/trainingService";

const primaryBtn =
  "inline-flex items-center justify-center rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-dark";
const outlineBtn =
  "inline-flex items-center justify-center rounded-xl border border-ink px-4 py-2 text-sm font-semibold text-ink hover:bg-ink hover:text-white";

function StatCard({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
      <p className="text-sm font-medium text-muted">{label}</p>
      <p className={`mt-3 text-3xl font-bold ${accent ? "text-brand" : "text-ink"}`}>{value}</p>
    </div>
  );
}

export default function StudentDashboard() {
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [placement, setPlacement] = useState<MyPlacement>({ grade: null, stream: null });
  const [summary, setSummary] = useState<Summary | null>(null);
  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [recent, setRecent] = useState<HistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      getMyProfile().then(({ profile: p, placement: pl }) => {
        setProfile(p);
        setPlacement(pl);
      }),
      getSummary().then(setSummary),
      getRecommendations().then(setRecs),
      listHistory().then((h) => setRecent(h.slice(0, 5))),
    ])
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load your dashboard."))
      .finally(() => setLoading(false));
  }, []);

  const o = summary?.overall;
  const name = profile?.full_name ?? "Student";
  const initials =
    name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";
  const photo = profile?.photo_path ? photoUrl(profile.photo_path) : null;
  const placementText = placement.grade
    ? `Grade ${placement.grade}${placement.stream ? ` · ${placement.stream}` : ""}`
    : "Grade not assigned yet";
  const average = o?.exam_average != null ? Math.round(o.exam_average) : null;

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold text-ink">Dashboard</h1>

      {error && <p role="alert" className="rounded-2xl bg-brand-tint px-4 py-3 text-sm text-brand">{error}</p>}

      {/* Profile */}
      <section className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-white p-5">
        <div className="flex min-w-0 items-center gap-4">
          {photo ? (
            <img src={photo} alt="" className="h-16 w-16 shrink-0 rounded-2xl object-cover" />
          ) : (
            <div
              aria-hidden
              className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-ink text-lg font-bold text-white"
            >
              {initials}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-lg font-bold text-ink">{name}</p>
            <p className="truncate text-sm text-muted">{placementText}</p>
            <p className="truncate text-sm text-muted">{profile?.school_name ?? "Aroon Accadamy"}</p>
          </div>
        </div>
        <Link to="/student/profile" className="shrink-0 text-sm font-semibold text-brand">
          Edit
        </Link>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Practice sessions" value={o ? String(o.training_sessions) : "—"} />
        <StatCard label="Examinations completed" value={o ? String(o.exams_completed) : "—"} />
        <StatCard label="Average exam score" value={average == null ? "—" : `${average}%`} accent />
        <StatCard label="Certificates" value={o ? String(o.certificates) : "—"} />
      </div>

      {/* Next steps */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-ink">Next steps for you</h2>
          <Link to="/student/progress" className="inline-flex items-center gap-1 text-sm font-semibold text-brand">
            All progress <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
        {loading && <p className="text-sm text-muted">Loading…</p>}
        {!loading && recs.length === 0 && (
          <p className="rounded-2xl border border-line bg-white p-5 text-sm text-muted">
            Practice a chapter to get your next steps.
          </p>
        )}
        <Recommendations items={recs} limit={3} />
      </section>

      {/* Recent activity */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-ink">Recent activity</h2>
          <Link to="/student/training" className={outlineBtn}>Practice now</Link>
        </div>

        {!loading && recent.length === 0 && (
          <p className="rounded-2xl border border-line bg-white p-5 text-sm text-muted">
            Your recent practice sessions will appear here.
          </p>
        )}

        {recent.length > 0 && (
          <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
            {recent.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">
                    {historyTitle(h)}
                    {historyChapter(h) ? ` · ${historyChapter(h)}` : ""}
                  </p>
                  <p className="text-sm text-muted">
                    {modeInfo[h.mode].label} · {h.completed_at ? new Date(h.completed_at).toLocaleDateString() : ""}
                  </p>
                </div>
                <span className={`shrink-0 text-base font-bold ${h.percentage >= 50 ? "text-ok" : "text-brand"}`}>
                  {Math.round(h.percentage)}%
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
