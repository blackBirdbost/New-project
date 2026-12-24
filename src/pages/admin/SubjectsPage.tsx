import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Spinner from "@/components/ui/Spinner";
import { listOfferings, type Offering } from "@/modules/academics/academicsService";

export default function SubjectsPage() {
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listOfferings()
      .then(setOfferings)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load subjects."))
      .finally(() => setLoading(false));
  }, []);

  // Grade 9 at the top, then 10, 11 and 12. Subjects A to Z inside each group.
  const groups = useMemo(() => {
    const sorted = [...offerings].sort(
      (a, b) =>
        Number(a.grade) - Number(b.grade) ||
        (a.stream ?? "").localeCompare(b.stream ?? "") ||
        a.subjectName.localeCompare(b.subjectName),
    );
    const map = new Map<string, Offering[]>();
    sorted.forEach((o) => {
      const key = `Grade ${o.grade} · ${o.stream ?? "Common"}`;
      map.set(key, [...(map.get(key) ?? []), o]);
    });
    return [...map.entries()];
  }, [offerings]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Subjects and chapters</h1>
        <p className="text-muted">Choose a subject to manage its chapters.</p>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {loading && <Spinner label="Loading subjects" />}

      {groups.map(([title, items]) => (
        <section key={title}>
          <h2 className="mb-2 text-lg font-bold">{title} <span className="text-sm font-normal text-muted">({items.length} subjects)</span></h2>
          <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
            {items.map((o) => (
              <Link key={o.id} to={`/admin/subjects/${o.id}`} className="flex min-h-[56px] items-center justify-between gap-3 px-4 py-3 hover:bg-ink-tint">
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{o.subjectName}</span>
                  <span className="text-sm text-muted">{o.chapterCount} chapter{o.chapterCount === 1 ? "" : "s"}</span>
                </span>
                <span className="flex items-center gap-2">
                  {!o.isActive && <Badge tone="danger">inactive</Badge>}
                  <ChevronRight size={18} className="text-muted" aria-hidden />
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
