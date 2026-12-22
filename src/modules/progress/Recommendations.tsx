import { Link } from "react-router-dom";
import type { Recommendation } from "./progressService";

const link = (r: Recommendation) => {
  if (r.kind === "weak_chapter") return `/student/training?mode=chapter&offering=${r.offering_id}&chapter=${r.chapter_id}`;
  if (r.kind === "start_subject") return `/student/training?mode=subject&offering=${r.offering_id}`;
  return "/student/training?mode=weak";
};

export default function Recommendations({ items, limit }: { items: Recommendation[]; limit?: number }) {
  const shown = limit ? items.slice(0, limit) : items;
  if (shown.length === 0) return null;

  return (
    <div className="space-y-3">
      {shown.map((r, i) => (
        <div key={i} className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-white p-5">
          <p className="min-w-0 flex-1 text-[15px] font-semibold leading-relaxed text-ink">{r.message}</p>
          <Link
            to={link(r)}
            className="shrink-0 rounded-xl border border-ink px-4 py-2 text-sm font-semibold text-ink transition hover:bg-ink hover:text-white"
          >
            Practice
          </Link>
        </div>
      ))}
    </div>
  );
}
