import { useEffect, useMemo, useState } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import { formatSize, listMyResources, openFile, resourceLabels, signedUrl, type MyResource } from "@/modules/resources/resourceService";

export default function StudentResourcesPage() {
  const [items, setItems] = useState<MyResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listMyResources()
      .then(setItems)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load resources."))
      .finally(() => setLoading(false));
  }, []);

  const bySubject = useMemo(() => {
    const map = new Map<string, MyResource[]>();
    items.forEach((r) => map.set(r.subject, [...(map.get(r.subject) ?? []), r]));
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [items]);

  const open = async (r: MyResource) => {
    setBusyId(r.id);
    setError(null);
    try {
      openFile(await signedUrl(r.path));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not open the file.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Learning resources</h1>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {loading && <Spinner label="Loading resources" />}
      {!loading && !error && items.length === 0 && (
        <EmptyState title="No resources yet" description="PDF materials for your grade and stream will appear here once your teachers publish them." />
      )}
      {bySubject.map(([subject, list]) => (
        <section key={subject} className="space-y-2">
          <h2 className="text-lg font-bold">{subject}</h2>
          {list.map((r) => (
            <Card key={r.id} className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">{r.title}</p>
                {r.description && <p className="text-sm text-muted">{r.description}</p>}
                <p className="text-sm text-muted">{r.chapter} · {resourceLabels[r.type]} · {formatSize(r.size)}</p>
              </div>
              <Button disabled={busyId === r.id} onClick={() => open(r)}>Open PDF</Button>
            </Card>
          ))}
        </section>
      ))}
    </div>
  );
}
