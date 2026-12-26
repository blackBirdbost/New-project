import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { subjectIcon } from "@/components/public/PublicParts";
import { buildTracks, getPublicCatalog, type Track } from "@/modules/catalog/catalogService";

const TRACK_KEYS = ["common", "social", "natural"] as const;
type TrackKey = (typeof TRACK_KEYS)[number];

const tabLabels: Record<TrackKey, string> = {
  common: "Grades 9 & 10 (Common)",
  social: "Grades 11 & 12 (Social Science)",
  natural: "Grades 11 & 12 (Natural Science)",
};

const panelTitles: Record<TrackKey, string> = {
  common: "Grades 9 and 10: Foundation",
  social: "Grades 11 and 12: Social Science Stream",
  natural: "Grades 11 and 12: Natural Science Stream",
};

export default function StreamsPage() {
  const [params, setParams] = useSearchParams();
  const [tracks, setTracks] = useState<Track[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const requested = params.get("track");
  const active: TrackKey = TRACK_KEYS.find((k) => k === requested) ?? "common";

  useEffect(() => {
    getPublicCatalog()
      .then((rows) => setTracks(buildTracks(rows)))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load subjects."));
  }, []);

  const track = tracks?.find((t) => t.key === active);

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-10">
      <div className="text-center">
        <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-[#0F5132]">
          <span className="h-2 w-2 rounded-full bg-[#0F5132]" aria-hidden />
          Curriculum and subject streams
        </p>
        <h1 className="mt-3 font-display text-4xl font-extrabold sm:text-5xl">Explore your exam path</h1>
        <p className="mx-auto mt-4 max-w-2xl text-zinc-600">
          Choose your grade and stream to see the subjects, practice tests, and exams available to you.
        </p>
      </div>

      <div
        role="tablist"
        className="mt-8 grid overflow-hidden rounded-lg border border-zinc-300 bg-white md:grid-cols-3"
      >
        {TRACK_KEYS.map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={active === k}
            onClick={() => setParams({ track: k })}
            className={`px-4 py-3 text-sm font-semibold transition sm:text-base ${
              active === k ? "bg-[#0F5132] text-white" : "text-[#111114] hover:bg-zinc-50"
            }`}
          >
            {tabLabels[k]}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mt-6 rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {!tracks && !error && <p className="mt-8 text-muted">Loading subjects…</p>}

      {track && (
        <section className="mt-8 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="font-display text-2xl font-bold">{panelTitles[active]}</h2>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold">{track.title}</span>
            <span className="rounded-full border border-[#0F5132] px-3 py-0.5 text-[#0F5132]">
              {track.tag} · {track.subjects.length} subjects
            </span>
          </div>

          <p className="mt-6 font-semibold">
            {active === "common" ? "Core subjects for all students" : "Subjects"}
          </p>

          {track.subjects.length === 0 ? (
            <p className="mt-3 text-muted">No subjects are open for this stream yet.</p>
          ) : (
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {track.subjects.map((s) => {
                const Icon = subjectIcon(s.label);
                return (
                  <div
                    key={s.label}
                    className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3"
                  >
                    <Icon size={20} className="shrink-0 text-[#0F5132]" aria-hidden />
                    <div>
                      <p className="font-semibold">{s.label}</p>
                      {active === "common" && s.category && (
                        <p className="text-xs text-muted">{s.category}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {active !== "common" && (
            <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-zinc-300 px-3 py-1 text-sm">
              <Check size={14} className="text-[#0F5132]" aria-hidden />
              Includes mock exams and explanations
            </p>
          )}
        </section>
      )}

      <div className="mt-10 text-center">
        <Link
          to="/register"
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F5132] px-6 py-3 font-semibold text-white transition hover:bg-[#0B3D26]"
        >
          Choose a stream to begin practice exams <ArrowRight size={18} aria-hidden />
        </Link>
      </div>
    </div>
  );
}
