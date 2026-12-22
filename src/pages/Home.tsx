import { useEffect, useState } from "react";
import { ArrowRight, BadgeCheck, FileText, LineChart, Timer } from "lucide-react";
import { Chip, OutlineLink, PrimaryLink, subjectIcon } from "@/components/public/PublicParts";
import { site } from "@/config/site";
import { buildTracks, getPublicCatalog, type Track } from "@/modules/catalog/catalogService";
import { getSiteText } from "@/modules/site/siteService";

// Shown until the database text loads, so the page is never empty.
const DEFAULT_SLOGAN = "The Only Purpose of Studying is to Be a Problem Solver";
const DEFAULT_HIGHLIGHT = "Problem Solver";

// Any saved text containing this is treated as an unfinished placeholder and is ignored.
const PLACEHOLDER = /your new slogan/i;

const pills = [
  { icon: FileText, label: "Practice Tests" },
  { icon: Timer, label: "Timed Exams" },
  { icon: LineChart, label: "Performance Analytics" },
];

// Splits the slogan so the highlighted phrase can be shown in red.
function highlightParts(text: string, phrase: string) {
  const i = phrase ? text.toLowerCase().indexOf(phrase.toLowerCase()) : -1;
  if (i === -1) return { before: text, match: "", after: "" };
  return {
    before: text.slice(0, i),
    match: text.slice(i, i + phrase.length),
    after: text.slice(i + phrase.length),
  };
}

export default function Home() {
  const [tracks, setTracks] = useState<Track[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [slogan, setSlogan] = useState(DEFAULT_SLOGAN);
  const [highlight, setHighlight] = useState(DEFAULT_HIGHLIGHT);

  useEffect(() => {
    getSiteText()
      .then((text) => {
        const s = text.home_slogan?.trim();
        const h = text.home_slogan_highlight?.trim();
        if (s && !PLACEHOLDER.test(s)) setSlogan(s);
        if (h && !PLACEHOLDER.test(h)) setHighlight(h);
      })
      .catch(() => {
        // Keep the default slogan if the text cannot be loaded.
      });

    getPublicCatalog()
      .then((rows) => setTracks(buildTracks(rows)))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load subjects."));
  }, []);

  const { before, match, after } = highlightParts(slogan, highlight);

  return (
    <div className="pb-16">
      <section className="mx-auto max-w-4xl px-4 pt-14 text-center">
        <h1 className="font-display text-4xl font-extrabold uppercase leading-tight sm:text-5xl">
          &ldquo;{before}
          {match && <span className="text-[#D71920]">{match}</span>}
          {after}&rdquo;
        </h1>
        <p className="mt-5 inline-block rounded-full border border-zinc-300 bg-white px-4 py-1.5 text-sm">
          {site.tagline}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <PrimaryLink to="/register">
            Start Training <ArrowRight size={18} aria-hidden />
          </PrimaryLink>
          <OutlineLink to="/streams">Explore Streams</OutlineLink>
        </div>
      </section>

      <section className="mt-12 flex justify-center px-4">
        <div className="flex w-72 flex-col items-center sm:w-80">
          <div className="relative grid h-72 w-72 place-items-center rounded-full bg-[#111114] sm:h-80 sm:w-80">
            <div className="absolute inset-3 rounded-full border-[14px] border-[#D71920]" />
            <div className="grid h-[72%] w-[72%] place-items-center rounded-full bg-white text-center">
              <div>
                <BadgeCheck className="mx-auto h-10 w-10" aria-hidden />
                <p className="mt-2 font-display text-3xl font-extrabold leading-tight">
                  Smart Exam<br />Training
                </p>
              </div>
            </div>
          </div>
          <div className="-mt-6 w-full rounded-md bg-[#D71920] py-4 text-center font-display text-2xl font-extrabold uppercase text-white shadow-[4px_4px_0_#111114]">
            Barachuu caala hubachuu
          </div>
        </div>
      </section>

      <section className="mx-auto mt-12 grid max-w-4xl gap-3 px-4 sm:grid-cols-3">
        {pills.map(({ icon: Icon, label }) => (
          <div
            key={label}
            className="flex items-center gap-3 rounded-lg border-2 border-[#111114] bg-white px-4 py-3 shadow-[3px_3px_0_#111114]"
          >
            <span className="grid h-8 w-8 place-items-center rounded-md bg-zinc-100">
              <Icon size={18} aria-hidden />
            </span>
            <span className="font-semibold">{label}</span>
          </div>
        ))}
      </section>

      <section className="mx-auto mt-14 max-w-6xl px-4">
        <h2 className="text-3xl font-bold">Grades and streams</h2>
        <p className="mt-1 text-muted">Select your level to access tailored exams and resources</p>

        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
        {!tracks && !error && <p className="mt-6 text-muted">Loading subjects…</p>}

        {tracks && (
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {tracks.map((t, i) => {
              const featured = i === 0;
              return (
                <a
                  key={t.key}
                  href={`/streams?track=${t.key}`}
                  className="flex flex-col overflow-hidden rounded-xl border-2 border-[#111114] bg-white shadow-[4px_4px_0_#111114] transition hover:-translate-y-0.5"
                >
                  <div className={`px-5 py-4 ${featured ? "bg-[#D71920] text-white" : ""}`}>
                    <p className="font-display text-xl font-bold">{t.title}</p>
                    <span
                      className={`mt-2 inline-block rounded px-2 py-0.5 text-xs font-bold ${
                        featured ? "bg-white text-[#111114]" : "bg-[#111114] text-white"
                      }`}
                    >
                      {t.tag}
                    </span>
                    <p className={`mt-2 text-sm ${featured ? "text-white/90" : "text-muted"}`}>
                      {t.subjects.length} Subjects
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 p-5">
                    {t.subjects.map((s) => (
                      <Chip key={s.label} icon={subjectIcon(s.label)}>{s.label}</Chip>
                    ))}
                  </div>
                </a>
              );
            })}
          </div>
        )}
      </section>

      <section className="mx-auto mt-14 max-w-6xl px-4">
        <div className="rounded-xl bg-[#111114] p-6 text-white sm:p-8">
          <h2 className="text-2xl font-bold">About the Platform</h2>
          <p className="mt-3 text-zinc-300">
            Teachers and administrators manage subjects, chapters, question banks, and materials.
          </p>
          <p className="mt-2 text-zinc-300">
            Students get a clear, personalized path from first practice to final exam, tracking academic history
            from Grade 9 through Grade 12.
          </p>
          <p className="mt-4 text-sm text-zinc-400">9–12 Grades · Full Coverage · Instant Grading</p>
        </div>
      </section>
    </div>
  );
}
