import { useEffect, useMemo, useState } from "react";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import { cleanSubjectName } from "@/modules/academics/subjectPicker";
import { getMyProfile } from "@/modules/profile/profileService";
import {
  CATEGORIES, categoryInfo, downloadMaterial, formatSize, listMyMaterials, readMaterial,
  type MaterialCategory, type StudentMaterial,
} from "@/modules/resources/materialService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

interface SubjectBlock {
  key: string;
  name: string;
  items: StudentMaterial[];
}

export default function StudentResourcesPage() {
  const [materials, setMaterials] = useState<StudentMaterial[]>([]);
  const [placement, setPlacement] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<{ key: string; category: MaterialCategory } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      listMyMaterials().then(setMaterials),
      getMyProfile()
        .then(({ placement: p }) =>
          setPlacement(p.grade ? `Grade ${p.grade}${p.stream ? ` · ${p.stream}` : ""}` : "")
        )
        .catch(() => setPlacement("")),
    ])
      .catch((e) => setError(msg(e)))
      .finally(() => setLoading(false));
  }, []);

  const blocks = useMemo<SubjectBlock[]>(() => {
    const map = new Map<string, SubjectBlock>();
    materials.forEach((m) => {
      const name = cleanSubjectName(m.subject);
      const key = name.toLowerCase();
      const block = map.get(key) ?? { key, name, items: [] };
      block.items.push(m);
      map.set(key, block);
    });
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [materials]);

  const openBlock = blocks.find((b) => b.key === open?.key);
  const openItems = openBlock && open
    ? openBlock.items.filter((m) => m.category === open.category)
    : [];

  const run = async (id: string, action: () => Promise<void>) => {
    setBusyId(id);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Learning resources</h1>
        {placement && <p className="text-sm text-muted">{placement}</p>}
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {loading && <Spinner label="Loading resources" />}

      {!loading && !error && blocks.length === 0 && (
        <EmptyState
          title="No resources yet"
          description="Teacher guides, text books and note books for your grade will appear here."
        />
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {blocks.map((b) => (
          <Card key={b.key} className="space-y-3">
            <p className="font-display text-lg font-bold uppercase tracking-wide">{b.name}</p>

            <div className="space-y-2">
              {CATEGORIES.map((c) => {
                const n = b.items.filter((m) => m.category === c).length;
                const selected = open?.key === b.key && open.category === c;
                if (n === 0) {
                  return (
                    <div key={c} className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-muted">
                      <span>{categoryInfo[c].short} · {categoryInfo[c].label}</span>
                      <span>None yet</span>
                    </div>
                  );
                }
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setOpen(selected ? null : { key: b.key, category: c })}
                    className={`flex w-full min-h-[44px] items-center justify-between rounded-lg border px-3 py-2 text-left text-sm font-semibold ${
                      selected ? "border-ink bg-ink text-white" : "border-line bg-white text-ink"
                    }`}
                  >
                    <span>{categoryInfo[c].short} · {categoryInfo[c].label}</span>
                    <span>{n} file{n === 1 ? "" : "s"}</span>
                  </button>
                );
              })}
            </div>
          </Card>
        ))}
      </div>

      {open && openBlock && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">
            {openBlock.name} · {categoryInfo[open.category].label}
          </h2>

          {openItems.map((m) => (
            <Card key={m.id} className="space-y-3">
              <div className="min-w-0">
                <p className="font-semibold">{m.title}</p>
                <p className="truncate text-sm text-muted">{m.file_name} · {formatSize(m.file_size_bytes)}</p>
                {!m.can_read && (
                  <p className="mt-1 text-xs font-semibold text-muted">Download to read this file</p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {m.can_read && (
                  <button
                    type="button"
                    onClick={() => run(m.id, () => readMaterial(m))}
                    disabled={busyId === m.id}
                    className="rounded-lg border border-ink px-4 py-2 text-sm font-semibold text-ink hover:bg-ink hover:text-white disabled:opacity-60"
                  >
                    Read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => run(m.id, () => downloadMaterial(m))}
                  disabled={busyId === m.id}
                  className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {busyId === m.id ? "Please wait…" : "Download"}
                </button>
              </div>
            </Card>
          ))}
        </section>
      )}
    </div>
  );
}
