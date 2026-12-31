import ProfileRing from "@/components/ProfileRing";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  ChartNoAxesCombined,
  ClipboardCheck,
  ClipboardList,
  GraduationCap,
  Play,
  Sparkles,
  Target,
  type LucideIcon,
} from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import MessageFromAdmin from "@/components/student/MessageFromAdmin";
import Recommendations from "@/modules/progress/Recommendations";
import { getRecommendations, getSummary, type Recommendation, type Summary } from "@/modules/progress/progressService";
import { getMyProfile, photoUrl, type MyPlacement, type MyProfile } from "@/modules/profile/profileService";
import { historyChapter, historyTitle, listHistory, modeInfo, type HistoryRow } from "@/modules/training/trainingService";

function StudentIdentity({ profile, placement }: { profile: MyProfile | null; placement: MyPlacement }) {
  const name = profile?.full_name ?? "Student";
  const initials =
    name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "?";
  const photo = profile?.photo_path ? photoUrl(profile.photo_path) : null;
  const details = [
    placement.grade ? `Grade ${placement.grade}` : null,
    placement.stream,
    profile?.school_name,
  ].filter(Boolean);

  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-line bg-white p-3 shadow-sm sm:p-4">
      {photo ? (
        <ProfileRing src={photo} alt="Profile photo" />
      ) : (
        <div aria-hidden className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-ink-tint text-lg font-bold text-ink ring-2 ring-white">
          {initials}
        </div>
      )}
      <div className="min-w-0">
        <p className="truncate font-display font-bold text-text">{name}</p>
        <p className="mt-0.5 truncate text-xs text-muted sm:text-sm">
          {details.length ? details.join(" · ") : "Complete your profile"}
        </p>
      </div>
      <GraduationCap className="ml-auto hidden shrink-0 text-ink sm:block" size={22} aria-hidden />
    </div>
  );
}

function StatTile({ label, value, Icon, hint }: { label: string; value: string; Icon: LucideIcon; hint: string }) {
  return (
    <div className="flex min-h-32 items-start gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink-tint text-ink">
        <Icon size={21} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="font-display text-2xl font-extrabold leading-tight text-text sm:text-3xl">{value}</p>
        <p className="mt-1 text-sm font-semibold leading-snug text-text">{label}</p>
        <p className="mt-1 text-xs text-muted">{hint}</p>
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
      listHistory().then((history) => setRecent(history.slice(0, 5))),
    ])
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load your dashboard."))
      .finally(() => setLoading(false));
  }, []);

  const overall = summary?.overall;
  const firstName = profile?.full_name?.trim().split(/\s+/)[0] || "there";
  const tiles = [
    { label: "Practice sessions", value: overall ? String(overall.training_sessions) : "—", hint: "Keep your momentum", Icon: ClipboardList },
    { label: "Exams completed", value: overall ? String(overall.exams_completed) : "—", hint: "Every attempt counts", Icon: ClipboardCheck },
    { label: "Average exam score", value: overall?.exam_average != null ? `${Math.round(overall.exam_average)}%` : "—", hint: "Your overall performance", Icon: ChartNoAxesCombined },
    { label: "Certificates earned", value: overall ? String(overall.certificates) : "—", hint: "Your achievements", Icon: Award },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 lg:space-y-7">
      <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.72fr)] lg:items-stretch">
        <div className="relative isolate overflow-hidden rounded-3xl bg-ink px-5 py-6 text-white shadow-md sm:px-8 sm:py-8">
          <div aria-hidden className="pointer-events-none absolute -right-12 -top-16 -z-10 h-56 w-56 rounded-full border-[28px] border-white/10" />
          <div aria-hidden className="pointer-events-none absolute -bottom-24 right-24 -z-10 h-48 w-48 rounded-full bg-white/5" />
          <div className="flex items-center gap-2 text-sm font-semibold text-white/80">
            <Sparkles size={17} aria-hidden />
            YOUR LEARNING SPACE
          </div>
          <h1 className="mt-3 max-w-2xl font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Welcome back, {firstName}!
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-white/85 sm:text-base">
            Small steps every day lead to big results. Pick up where you left off and keep preparing for success.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button to="/student/training" className="border border-white bg-white text-ink shadow-sm hover:bg-green-50 hover:text-ink">
              <Play size={17} fill="currentColor" aria-hidden /> Start practicing
            </Button>
            <Button to="/student/examinations" variant="secondary" className="border-white/70 bg-transparent text-white hover:bg-white/10 hover:text-white">
              Explore exams <ArrowRight size={17} aria-hidden />
            </Button>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <StudentIdentity profile={profile} placement={placement} />
          <div className="flex flex-1 flex-col justify-between rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-center gap-2 text-ink">
              <Target size={20} aria-hidden />
              <h2 className="font-display font-bold text-text">Your next step</h2>
            </div>
            <p className="mt-3 text-sm leading-6 text-muted">
              {recs.length > 0
                ? "A learning recommendation is ready based on your progress."
                : "Build a steady study routine with practice and examinations."}
            </p>
            <Button to="/student/progress" variant="secondary" className="mt-4 w-full justify-between">
              View learning progress <ArrowRight size={17} aria-hidden />
            </Button>
          </div>
        </div>
      </section>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-bad">{error}</p>}

      <MessageFromAdmin />

      <section aria-labelledby="overview-heading" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink">At a glance</p>
            <h2 id="overview-heading" className="mt-1 font-display text-xl font-extrabold text-text sm:text-2xl">Your learning overview</h2>
          </div>
          <p className="text-xs text-muted">Your activity and achievements</p>
        </div>
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4 sm:gap-4">
          {tiles.map((tile) => (
            <StatTile key={tile.label} {...tile} />
          ))}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
        <section className="min-w-0 space-y-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink">Personalized for you</p>
              <h2 className="mt-1 font-display text-xl font-extrabold text-text">Recommended next steps</h2>
            </div>
            <Button to="/student/progress" variant="ghost" className="shrink-0 px-2">All progress <ArrowRight size={16} aria-hidden /></Button>
          </div>
          {recs.length > 0 ? (
            <Recommendations items={recs} limit={3} />
          ) : (
            <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink-tint text-ink"><BookOpen size={20} aria-hidden /></span>
                <div>
                  <p className="font-semibold text-text">Your study journey starts here</p>
                  <p className="mt-1 text-sm text-muted">Practice regularly to unlock progress recommendations.</p>
                </div>
              </div>
              <Button to="/student/training" variant="secondary" className="mt-4">Start a practice session</Button>
            </div>
          )}
        </section>

        <section className="min-w-0 space-y-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink">Keep going</p>
              <h2 className="mt-1 font-display text-xl font-extrabold text-text">Recent activity</h2>
            </div>
            <Button to="/student/training" variant="ghost" className="shrink-0 px-2">Practice <ArrowRight size={16} aria-hidden /></Button>
          </div>
          <div className="space-y-2 rounded-2xl border border-line bg-white p-3 shadow-sm sm:p-4">
            {loading && <Spinner label="Loading your activity" />}
            {!loading && recent.length === 0 && (
              <EmptyState title="No activity yet" description="Your recent practice sessions will appear here." />
            )}
            {recent.map((item) => (
              <div key={item.id} className="flex items-center gap-3 rounded-xl border border-line/80 p-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ink-tint text-ink">
                  <BookOpen size={19} aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-text">
                    {historyTitle(item)}{historyChapter(item) ? ` · ${historyChapter(item)}` : ""}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {modeInfo[item.mode].label} · {item.completed_at ? new Date(item.completed_at).toLocaleDateString() : ""}
                  </p>
                </div>
                <Badge tone={item.percentage >= 50 ? "success" : "danger"}>{Math.round(item.percentage)}%</Badge>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
