import { useEffect, useState } from "react";
import { Award, ClipboardCheck, ClipboardList, TrendingUp, type LucideIcon } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import MessageFromAdmin from "@/components/student/MessageFromAdmin";
import Recommendations from "@/modules/progress/Recommendations";
import { getRecommendations, getSummary, type Recommendation, type Summary } from "@/modules/progress/progressService";
import { getMyProfile, photoUrl, type MyPlacement, type MyProfile } from "@/modules/profile/profileService";
import { historyChapter, historyTitle, listHistory, modeInfo, type HistoryRow } from "@/modules/training/trainingService";

const PHOTO_SIZE = 176;

// Photo inside a black, white, and red ring, matching the emblem style.
function PhotoRing({ src, alt, size }: { src: string; alt: string; size: number }) {
  return (
    <div
      className="rounded-full p-[6px] shadow-md"
      style={{
        width: size,
        height: size,
        background:
          "conic-gradient(#111111 0deg 120deg, #ffffff 120deg 170deg, #d71920 170deg 290deg, #ffffff 290deg 340deg, #111111 340deg 360deg)",
      }}
    >
      <div className="h-full w-full overflow-hidden rounded-full bg-white">
        <img src={src} alt={alt} className="h-full w-full object-cover" />
      </div>
    </div>
  );
}

// Circle photo, with the student's name written horizontally underneath.
function ProfileCard({ profile, placement }: { profile: MyProfile | null; placement: MyPlacement }) {
  const name = profile?.full_name ?? "Student";
  const initials =
    name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";
  const photo = profile?.photo_path ? photoUrl(profile.photo_path) : null;

  const details = [
    placement.grade ? `Grade ${placement.grade}` : null,
    placement.stream,
    profile?.school_name,
  ].filter(Boolean);

  return (
    <div className="flex flex-col items-center rounded-2xl border border-line bg-white px-6 py-8 text-center">
      {photo ? (
        <PhotoRing src={photo} alt="Profile photo" size={PHOTO_SIZE} />
      ) : (
        <div
          aria-hidden
          className="grid place-items-center rounded-full bg-ink-tint text-4xl font-bold text-ink ring-4 ring-page"
          style={{ width: PHOTO_SIZE, height: PHOTO_SIZE }}
        >
          {initials}
        </div>
      )}

      <p className="mt-6 w-full break-words font-display text-xl font-bold text-text">{name}</p>
      <p className="mt-1 text-sm text-muted">
        {details.length > 0 ? details.join(" · ") : "Profile not complete"}
      </p>
    </div>
  );
}

// One stat tile: icon, number and label. Neutral card, one blue accent.
function StatTile({ label, value, Icon }: { label: string; value: string; Icon: LucideIcon }) {
  return (
    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-white p-4 sm:p-5">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink-tint text-ink">
        <Icon size={20} aria-hidden />
      </span>
      <div>
        <p className="font-display text-3xl font-bold text-text">{value}</p>
        <p className="mt-1 text-sm text-muted">{label}</p>
      </div>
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

  const tiles = [
    { label: "Practice sessions", value: o ? String(o.training_sessions) : "—", Icon: ClipboardList },
    { label: "Examinations completed", value: o ? String(o.exams_completed) : "—", Icon: ClipboardCheck },
    {
      label: "Average exam score",
      value: o?.exam_average != null ? `${Math.round(o.exam_average)}%` : "—",
      Icon: TrendingUp,
    },
    { label: "Certificates", value: o ? String(o.certificates) : "—", Icon: Award },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}

      <ProfileCard profile={profile} placement={placement} />

      <MessageFromAdmin />

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {tiles.map((t) => (
          <StatTile key={t.label} label={t.label} value={t.value} Icon={t.Icon} />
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
              <p className="truncate font-semibold">
                {historyTitle(h)}{historyChapter(h) ? ` · ${historyChapter(h)}` : ""}
              </p>
              <p className="text-sm text-muted">
                {modeInfo[h.mode].label} · {h.completed_at ? new Date(h.completed_at).toLocaleDateString() : ""}
              </p>
            </div>
            <Badge tone={h.percentage >= 50 ? "success" : "danger"}>{Math.round(h.percentage)}%</Badge>
          </Card>
        ))}
      </section>
    </div>
  );
}
