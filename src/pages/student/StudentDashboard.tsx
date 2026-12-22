import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Recommendations from "@/modules/progress/Recommendations";
import { getRecommendations, getSummary, type Recommendation, type Summary } from "@/modules/progress/progressService";
import { getMyProfile, photoUrl, type MyPlacement, type MyProfile } from "@/modules/profile/profileService";

function Stat({ value, label }: { value: number | undefined; label: string }) {
  return (
    <div className="text-center">
      <p className="text-3xl font-bold text-forest-ink">{value ?? "—"}</p>
      <p className="mt-1 text-xs font-medium text-forest-muted sm:text-sm">{label}</p>
    </div>
  );
}

export default function StudentDashboard() {
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [placement, setPlacement] = useState<MyPlacement>({ grade: null, stream: null });
  const [summary, setSummary] = useState<Summary | null>(null);
  const [recs, setRecs] = useState<Recommendation[]>([]);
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
    ])
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load your dashboard."))
      .finally(() => setLoading(false));
  }, []);

  const o = summary?.overall;
  const average = o?.exam_average != null ? Math.round(o.exam_average) : null;
  const name = profile?.full_name ?? "Student";
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";
  const photo = profile?.photo_path ? photoUrl(profile.photo_path) : null;
  const placementText = placement.grade
    ? `Grade ${placement.grade}${placement.stream ? ` · ${placement.stream}` : ""}`
    : "Grade not assigned yet";

  return (
    <div className="rounded-[32px] bg-mint-bg p-5 font-lexend text-forest-ink sm:p-7">
      <h1 className="text-3xl font-bold">Dashboard</h1>

      {error && <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-bad">{error}</p>}

      {/* Profile hero */}
      <section className="mt-5 rounded-[32px] bg-forest p-6 text-white">
        <p className="text-base font-semibold text-white/90">Smart Exam Training</p>

        <div className="mt-5 flex items-center gap-4">
          {photo ? (
            <img
              src={photo}
              alt={`${name} photo`}
              className="h-20 w-20 shrink-0 rounded-full border-4 border-sun object-cover"
            />
          ) : (
            <div
              aria-hidden
              className="grid h-20 w-20 shrink-0 place-items-center rounded-full border-4 border-sun bg-mint text-xl font-bold text-forest-deep"
            >
              {initials}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-2xl font-bold">{name}</p>
            <p className="truncate text-sm text-white/85">{profile?.school_name ?? "Aroon Accadamy"}</p>
            <p className="text-sm text-white/85">{placementText}</p>
          </div>
        </div>

        <p className="mt-7 text-lg font-semibold text-white/95">Average exam score</p>
        <p className="text-6xl font-bold leading-none">{average == null ? "—" : `${average}%`}</p>
        <div className="mt-5 h-3 w-full rounded-full bg-forest-deep">
          <div className="h-3 rounded-full bg-sun transition-all" style={{ width: `${Math.min(100, average ?? 0)}%` }} />
        </div>
      </section>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-3 gap-2">
        <Stat value={o?.training_sessions} label="Practice sessions" />
        <Stat value={o?.exams_completed} label="Exams completed" />
        <Stat value={o?.certificates} label="Certificates" />
      </div>

      {/* Next steps */}
      <section className="mt-8 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Next steps for you</h2>
          <Link to="/student/progress" className="text-sm font-semibold text-forest underline underline-offset-4">
            All progress
          </Link>
        </div>

        {loading && <p className="text-sm text-forest-muted">Loading your next steps…</p>}
        {!loading && recs.length === 0 && (
          <p className="rounded-[24px] bg-white p-5 text-sm text-forest-muted">
            Practice a chapter to get your next steps.
          </p>
        )}
        <Recommendations items={recs} limit={3} />
      </section>
    </div>
  );
}
