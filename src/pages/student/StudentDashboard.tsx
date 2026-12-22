import { useEffect, useState } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import Recommendations from "@/modules/progress/Recommendations";
import { getRecommendations, getSummary, type Recommendation, type Summary } from "@/modules/progress/progressService";
import { getMyProfile, photoUrl, type MyPlacement, type MyProfile } from "@/modules/profile/profileService";
import { historyChapter, historyTitle, listHistory, modeInfo, type HistoryRow } from "@/modules/training/trainingService";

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
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";
  const photo = profile?.photo_path ? photoUrl(profile.photo_path) : null;
  const placementText = placement.grade
    ? `Grade ${placement.grade}${placement.stream ? ` · ${placement.stream}` : ""}`
    : "Grade not assigned yet";

  const cards = [
    { label: "Practice sessions", value: o ? String(o.training_sessions) : "—" },
    { label: "Examinations completed", value: o ? String(o.exams_completed) : "—" },
    { label: "Average exam score", value: o?.exam_average != null ? `${Math.round(o.exam_average)}%` : "—" },
    { label: "Certificates", value: o ? String(o.certificates) : "—" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}

      {/* Profile */}
      <Card className="flex items-center gap-4">
        {photo ? (
          <img src={photo} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover" />
        ) : (
          <div aria-hidden className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-ink-tint font-display text-lg font-bold text-ink">
            {initials}
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-bold">{name}</p>
          <p className="truncate text-sm text-muted">{placementText}</p>
          <p className="truncate text-sm text-muted">{profile?.school_name ?? "Aroon Accadamy"}</p>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label}>
            <p className="text-sm text-muted">{c.label}</p>
            <p className="mt-1 font-display text-3xl font-bold">{c.value}</p>
          </Card>
        ))}
      </div>

      {recs.length > 0 && (
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Next steps for you</h2>
            <Button to="/student/progress" variant="ghost">All progress</Button>
          </div>
          <Recommendations items={recs} limit={3} />
        </section>
      )}

      <section className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Recent activity</h2>
          <Button to="/student/training" variant="secondary">Practice now</Button>
        </div>
        {loading && <Spinner label="Loading" />}
        {!loading && recent.length === 0 && (
          <EmptyState title="No activity yet" description="Your recent practice sessions will appear here." />
        )}
        {recent.map((h) => (
          <Card key={h.id} className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-semibold">{historyTitle(h)}{historyChapter(h) ? ` · ${historyChapter(h)}` : ""}</p>
              <p className="text-sm text-muted">{modeInfo[h.mode].label} · {h.completed_at ? new Date(h.completed_at).toLocaleDateString() : ""}</p>
            </div>
            <Badge tone={h.percentage >= 50 ? "success" : "danger"}>{Math.round(h.percentage)}%</Badge>
          </Card>
        ))}
      </section>
    </div>
  );
}
