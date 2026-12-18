import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import { listMySubjects, type MySubject } from "@/modules/academics/academicsService";

export default function MySubjectsPage() {
  const [subjects, setSubjects] = useState<MySubject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listMySubjects()
      .then(setSubjects)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load your subjects."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">My subjects</h1>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {loading && <Spinner label="Loading your subjects" />}
      {!loading && !error && subjects.length === 0 && (
        <EmptyState title="No subjects yet" description="Subjects for your grade and stream will appear here." />
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {subjects.map((s) => (
          <Card key={s.id}>
            <h2 className="text-lg font-bold">{s.name}</h2>
            {s.chapters.length === 0 ? (
              <p className="mt-1 text-sm text-muted">No chapters published yet.</p>
            ) : (
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
                {s.chapters.map((c) => <li key={c.id}>{c.title}</li>)}
              </ol>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
