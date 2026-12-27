import { useEffect, useState } from "react";
import { ArrowRight, FileText, Info, Layers, LineChart, ShieldCheck, Timer } from "lucide-react";
import { Link } from "react-router-dom";
import { OutlineLink, PrimaryLink } from "@/components/public/PublicParts";
import BrandCircle from "@/components/public/BrandCircle";
import AnimatedSlogan from "@/components/public/AnimatedSlogan";
import QuoteBanner from "@/components/public/QuoteBanner";
import { site } from "@/config/site";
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

const pages = [
  {
    to: "/streams",
    icon: Layers,
    title: "Grades and streams",
    text: "Choose your grade and stream to see the subjects and exams available to you.",
  },
  {
    to: "/about",
    icon: Info,
    title: "About the platform",
    text: "Learn how Aroon Academy supports teachers, administrators, and students.",
  },
  {
    to: "/verify",
    icon: ShieldCheck,
    title: "Verify a certificate",
    text: "Check whether a certificate issued by Aroon Academy is genuine.",
  },
];

export default function Home() {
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
  }, []);

  return (
    <div className="bg-[#f8fafc] pb-16">
      {/* 1st: emblem and tagline card */}
      <section className="flex flex-col items-center px-4 pt-12">
        <BrandCircle size={288} />
        <QuoteBanner />
      </section>

      {/* 2nd: slogan, tagline pill, and buttons */}
      <section
        className="mt-12 border-b border-emerald-900/5 px-4 pb-16 pt-12 sm:px-6 lg:px-8"
        style={{
          backgroundColor: "#f0fdf4",
          backgroundImage:
            "radial-gradient(circle at 50% 0%, rgba(16,185,129,0.14) 0%, rgba(236,253,245,0.65) 45%, rgba(248,250,252,0.98) 88%)",
        }}
      >
        <div className="mx-auto max-w-4xl text-center">
          <AnimatedSlogan text={slogan} highlight={highlight} />

          <p className="mx-auto mt-6 inline-flex items-center gap-2.5 rounded-full border border-emerald-600/30 bg-[#ecfdf5] px-4 py-2 text-sm font-medium text-[#064e3b] shadow-sm">
            {site.tagline}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
            <PrimaryLink to="/register">
              Start Training <ArrowRight size={18} aria-hidden />
            </PrimaryLink>
            <OutlineLink to="/streams">Explore Streams</OutlineLink>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-12 grid max-w-4xl gap-4 px-4 sm:grid-cols-3">
        {pills.map(({ icon: Icon, label }) => (
          <div
            key={label}
            className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md"
          >
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-emerald-500/20 bg-[#ecfdf5] text-[#059669]">
              <Icon size={18} aria-hidden />
            </span>
            <span className="font-display font-semibold text-slate-900">{label}</span>
          </div>
        ))}
      </section>

      <section className="mx-auto mt-14 max-w-4xl px-4">
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Explore Aroon Academy
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          {pages.map(({ to, icon: Icon, title, text }) => (
            <Link
              key={to}
              to={to}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-[#059669] hover:shadow-xl hover:shadow-emerald-900/10"
            >
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#064e3b] text-white shadow-sm">
                <Icon size={20} aria-hidden />
              </span>
              <p className="mt-4 font-display text-lg font-bold text-slate-900">{title}</p>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{text}</p>
              <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-[#059669]">
                Open <ArrowRight size={14} aria-hidden />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
