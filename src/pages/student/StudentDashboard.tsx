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

const PHOTO_SIZE = 184;

const ringCss = `
@keyframes prSpin { to { transform: rotate(360deg); } }
@keyframes prGlow {
  0%, 100% {
    filter: drop-shadow(0 0 5px rgba(215, 25, 32, 0.55)) drop-shadow(0 0 4px rgba(255, 255, 255, 0.7));
  }
  50% {
    filter: drop-shadow(0 0 16px rgba(215, 25, 32, 0.9)) drop-shadow(0 0 10px rgba(255, 255, 255, 0.95));
  }
}
.pr-wrap {
  position: relative;
  border-radius: 9999px;
  animation: prGlow 3.6s ease-in-out infinite;
}
.pr-ring {
  position: absolute;
  inset: 0;
  border-radius: 9999px;
  background: conic-gradient(
    #111111 0deg 100deg,
    #ffffff 100deg 135deg,
    #d71920 135deg 245deg,
    #ffffff 245deg 280deg,
    #111111 280deg 360deg
  );
  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 10px), #000 calc(100% - 9px));
          mask: radial-gradient(farthest-side, transparent calc(100% - 10px), #000 calc(100% - 9px));
  animation: prSpin 14s linear infinite;
}
.pr-photo {
  position: absolute;
  inset: 10px;
  border-radius: 9999px;
  overflow: hidden;
  background: #ffffff;
  display: grid;
  place-items: center;
}
@media (prefers-reduced-motion: reduce) {
  .pr-wrap, .pr-ring { animation: none; }
}
`;

// Photo inside a slowly turning black, white, and red ring with a soft pulsing glow.
// Without a photo, the student's initials appear inside the same ring.
function PhotoRing({ src, alt, initials, size }: { src?: string; alt: string; initials: string; size: number }) {
  return (
    <>
      <style>{ringCss}</style>
      <div className="pr-wrap" style={{ width: size, height: size }}>
        <span className="pr-ring" aria-hidden />
        <div className="pr-photo">
          {src ? (
            <img src={src} alt={alt} className="h-full w-full object-cover" />
          ) : (
            <span aria-hidden className="text-4xl font-bold text-ink">{initials}</span>
          )}
        </div>
      </div>
    </>
  );
}

// Ethiopian flag: green, yellow, and red bands with a blue disc in the centre.
function EthiopianFlag() {
  return (
    <svg viewBox="0 0 36 24" className="h-6 w-9 rounded-sm shadow-sm" aria-label="Ethiopian flag" role="img">
      <rect width="36" height="8" fill="#078930" />
      <rect y="8" width="36" height="8" fill="#FCDD09" />
      <rect y="16" width="36" height="8" fill="#DA121A" />
      <circle cx="18" cy="12" r="4.2" fill="#0F47AF" />
      <polygon
        points="18,8.9 18.9,11.5 21.6,11.5 19.4,13.1 20.2,15.7 18,14.1 15.8,15.7 16.6,13.1 14.4,11.5 17.1,11.5"
        fill="#FCDD09"
      />
    </svg>
  );
}

// Oromia regional flag (approximation): green, red, and white bands.
function OromiaFlag() {
  return (
    <svg viewBox="0 0 36 24" className="h-6 w-9 rounded-sm shadow-sm" aria-label="Oromia regional flag" role="img">
      <rect width="36" height="8" fill="#1A7F37" />
      <rect y="8" width="36" height="8" fill="#FFFFFF" />
      <rect y="16" width="36" height="8" fill="#D71920" />
    </svg>
  );
}

// Card with a mixed green, yellow, red, and black border, and a flag in each top corner.
function BorderedCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      <div
        className="rounded-2xl p-[2px] shadow-sm"
        style={{
          background:
            "linear-gradient(120deg, #059669 0%, #FCDD09 25%, #DA121A 50%, #111111 75%, #059669 100%)",
        }}
      >
        <div className="rounded-[14px] bg-white">{children}</div>
      </div>
      <div className="pointer-events-none absolute -top-3 left-4">
        <OromiaFlag />
      </div>
      <div className="pointer-events-none absolute -top-3 right-4">
        <EthiopianFlag />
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
    <BorderedCard>
      <div className="flex flex-col items-center px-6 py-8 text-center">
        <PhotoRing src={photo ?? undefined} alt="Profile photo" initials={initials} size={PHOTO_SIZE} />

        <p className="mt-7 w-full break-words font-display text-2xl font-extrabold uppercase tracking-wide text-slate-900 sm:text-3xl">
          {name}
        </p>
        <p className="mt-2 text-sm text-muted">
          {details.length > 0 ? details.join(" · ") : "Profile not complete"}
        </p>
      </div>
    </BorderedCard>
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
    <div className="mx-auto max-w-3xl space-y-6 pt-3">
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
