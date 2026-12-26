import { useEffect, useMemo, useRef, useState } from "react";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import { cleanSubjectName } from "@/modules/academics/subjectPicker";
import { getMyProfile } from "@/modules/profile/profileService";
import {
  CATEGORIES, categoryInfo, formatSize, listMyMaterials,
  type MaterialCategory, type StudentMaterial,
} from "@/modules/resources/materialService";
import {
  downloadPdf, isSavedOffline, openOfflinePdf, openPdf, prefetchPdf, pruneOffline,
  removeOfflineCopy, saveOffline, watchProgress, type PdfRef, type Progress, type ProgressState,
} from "@/modules/resources/pdfLoader";
import { firstPageImage } from "@/modules/resources/pdfPreview";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

const LIST_CACHE_KEY = "student-resources-cache";
const AUTO_SAVE_KEY = "student-resources-auto-save";

interface ListCache {
  placement: string;
  materials: StudentMaterial[];
}

function readListCache(): ListCache | null {
  try {
    const raw = localStorage.getItem(LIST_CACHE_KEY);
    return raw ? (JSON.parse(raw) as ListCache) : null;
  } catch {
    return null;
  }
}

function writeListCache(value: ListCache) {
  try {
    localStorage.setItem(LIST_CACHE_KEY, JSON.stringify(value));
  } catch {
    // Storage full or blocked.
  }
}

interface SubjectBlock {
  key: string;
  name: string;
  items: StudentMaterial[];
}

type Action = "read" | "readOffline" | "download" | "save";

interface BusyState {
  id: string;
  action: Action;
}

const busyLabel: Record<Action, string> = {
  read: "Opening…",
  readOffline: "Opening from this phone…",
  download: "Downloading…",
  save: "Saving for offline…",
};

function ProgressRing({ percent }: { percent: number | null }) {
  const size = 72;
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const value = percent ?? 0;
  const offset = percent === null ? circumference * 0.75 : circumference - (value / 100) * circumference;

  return (
    <div
      className="relative grid h-[72px] w-[72px] shrink-0 place-items-center"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent ?? undefined}
      aria-label="File progress"
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#E5E7EB" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#2A35C9"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-300"
        />
      </svg>
      <span className="absolute text-sm font-bold text-text">{percent === null ? "…" : `${percent}%`}</span>
    </div>
  );
}

// Live ring for one file. It follows the shared download, so Save offline shows real progress.
function LiveRing({ file, label }: { file: PdfRef; label: string }) {
  const [s, setS] = useState<ProgressState>({ percent: 0, loaded: 0 });

  useEffect(() => watchProgress(file.file_path, (percent, loaded) => setS({ percent, loaded })), [file.file_path]);

  return (
    <div className="flex items-center gap-4 rounded-lg bg-white p-3">
      <ProgressRing percent={s.percent} />
      <div className="min-w-0 text-sm">
        <p className="font-semibold text-text">{label}</p>
        <p className="text-muted">
          {formatSize(s.loaded)}
          {file.file_size_bytes ? ` of ${formatSize(file.file_size_bytes)}` : ""}
        </p>
      </div>
    </div>
  );
}

function FirstPagePreview({ file }: { file: PdfRef }) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setSrc(null);
    setFailed(null);
    firstPageImage(file)
      .then((url) => { if (active) setSrc(url); })
      .catch((e) => { if (active) setFailed(msg(e)); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file.file_path]);

  if (failed) {
    return (
      <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-line bg-white px-3 text-center text-xs text-muted">
        Preview unavailable: {failed}
      </div>
    );
  }

  if (!src) {
    return (
      <div className="flex h-24 items-center justify-center rounded-lg border border-line bg-white text-xs text-muted">
        Loading first page…
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`First page of ${file.file_name}`}
      className="max-h-96 w-full rounded-lg border border-line bg-white object-contain object-top"
    />
  );
}

export default function StudentResourcesPage() {
  const [materials, setMaterials] = useState<StudentMaterial[]>([]);
  const [placement, setPlacement] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [open, setOpen] = useState<{ key: string; category: MaterialCategory } | null>(null);
  const [busy, setBusy] = useState<BusyState | null>(null);
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [prefetchingId, setPrefetchingId] = useState<string | null>(null);
  const [autoSave, setAutoSave] = useState(() => localStorage.getItem(AUTO_SAVE_KEY) !== "off");
  const fileListRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const cache = readListCache();
      if (cache && active) {
        setPlacement(cache.placement);
        setMaterials(cache.materials);
        setLoading(false);
      }

      try {
        const [list, placementText] = await Promise.all([
          listMyMaterials(),
          getMyProfile()
            .then(({ placement: p }) => (p.grade ? `Grade ${p.grade}${p.stream ? ` · ${p.stream}` : ""}` : ""))
            .catch(() => ""),
        ]);
        if (!active) return;
        setMaterials(list);
        setPlacement(placementText);
        writeListCache({ placement: placementText, materials: list });
        void pruneOffline(list.map((m) => m.file_path));
      } catch (e) {
        if (!active) return;
        if (cache) setNotice("Could not refresh the list. Showing the resources saved on this phone.");
        else setError(msg(e));
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const map: Record<string, boolean> = {};
      for (const m of materials) map[m.file_path] = await isSavedOffline(m);
      if (active) setSaved(map);
    })();
    return () => { active = false; };
  }, [materials]);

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

  const openBlock = blocks.find((b) => b.key === open?.key) ?? null;

  useEffect(() => {
    if (open && fileListRef.current) {
      fileListRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [open]);

  // Background save for the open category: only when auto-save is on and the phone is online.
  useEffect(() => {
    if (!open || !openBlock || !autoSave || !navigator.onLine) return;
    const pending = openBlock.items.filter((m) => m.category === open.category);

    let cancelled = false;
    (async () => {
      for (const m of pending) {
        if (cancelled) return;
        if (await isSavedOffline(m)) {
          setSaved((s) => ({ ...s, [m.file_path]: true }));
          continue;
        }
        setPrefetchingId(m.id);
        const ok = await prefetchPdf(m);
        if (cancelled) return;
        setSaved((s) => ({ ...s, [m.file_path]: ok }));
      }
      if (!cancelled) setPrefetchingId(null);
    })();

    return () => {
      cancelled = true;
      setPrefetchingId(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, openBlock, autoSave]);

  const toggleAutoSave = () => {
    const next = !autoSave;
    setAutoSave(next);
    localStorage.setItem(AUTO_SAVE_KEY, next ? "on" : "off");
  };

  const toggleCategory = (key: string, category: MaterialCategory) => {
    const same = open?.key === key && open.category === category;
    setOpen(same ? null : { key, category });
    setNotice(null);
  };

  const run = async (m: StudentMaterial, action: Action, task: (onProgress: Progress) => Promise<void>) => {
    setError(null);
    setNotice(null);
    setBusy({ id: m.id, action });
    try {
      await task(() => {});
      if (action === "download") setNotice(`${m.file_name} was saved to your Downloads.`);
      if (action === "save") setNotice(`${m.title} is saved on this phone. You can read it without internet.`);
    } catch (e) {
      setError(msg(e));
    } finally {
      const ok = await isSavedOffline(m);
      setSaved((s) => ({ ...s, [m.file_path]: ok }));
      setBusy(null);
    }
  };

  const removeCopy = async (m: StudentMaterial) => {
    setError(null);
    setNotice(null);
    try {
      await removeOfflineCopy(m);
      setSaved((s) => ({ ...s, [m.file_path]: false }));
      setNotice(`The offline copy of ${m.title} was removed from this phone.`);
    } catch (e) {
      setError(msg(e));
    }
  };

  const renderFile = (m: StudentMaterial) => {
    const isBusy = busy?.id === m.id;
    const isSaved = !!saved[m.file_path];
    const showRing = prefetchingId === m.id || (isBusy && busy?.action !== "readOffline");
    const ringLabel =
      isBusy && busy?.action === "download" ? "Downloading…" :
      isBusy && busy?.action === "read" ? "Opening…" :
      "Saving for offline…";

    return (
      <div key={m.id} className="space-y-3 rounded-xl border border-line bg-page p-3">
        <FirstPagePreview file={m} />

        <div className="min-w-0">
          <p className="font-semibold">{m.title}</p>
          <p className="truncate text-sm text-muted">
            {m.file_name} · {formatSize(m.file_size_bytes)}
          </p>
          <p className={`mt-1 text-xs font-semibold ${isSaved ? "text-ok" : "text-muted"}`}>
            {isSaved ? "Saved on this phone" : prefetchingId === m.id ? "Saving for offline…" : "Not saved on this phone yet"}
          </p>
          {!m.can_read && <p className="mt-1 text-xs font-semibold text-muted">Download to read this file</p>}
        </div>

        {showRing && <LiveRing file={m} label={ringLabel} />}
        {isBusy && busy?.action === "readOffline" && (
          <p className="text-sm font-semibold text-text">{busyLabel.readOffline}</p>
        )}

        <div className="flex flex-wrap gap-2">
          {m.can_read && (
            <button
              type="button"
              onClick={() => run(m, "read", (p) => openPdf(m, p))}
              disabled={busy !== null}
              className="rounded-lg border border-ink bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-ink hover:text-white disabled:opacity-60"
            >
              Read
            </button>
          )}

          {m.can_read && (
            <button
              type="button"
              onClick={() => run(m, "readOffline", () => openOfflinePdf(m))}
              disabled={busy !== null || !isSaved}
              title={isSaved ? "Open the saved copy" : "Save offline first"}
              className="rounded-lg border border-ink bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-ink hover:text-white disabled:opacity-40"
            >
              Read offline
            </button>
          )}

          <button
            type="button"
            onClick={() => run(m, "download", (p) => downloadPdf(m, p))}
            disabled={busy !== null}
            className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            Download
          </button>

          {isSaved ? (
            <button
              type="button"
              onClick={() => removeCopy(m)}
              disabled={busy !== null}
              className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold text-muted disabled:opacity-60"
            >
              Remove offline copy
            </button>
          ) : (
            <button
              type="button"
              onClick={() => run(m, "save", (p) => saveOffline(m, p))}
              disabled={busy !== null}
              className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold text-muted disabled:opacity-60"
            >
              Save offline
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Learning resources</h1>
        {placement && <p className="text-sm text-muted">{placement}</p>}
      </div>

      <label className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 text-sm">
        <span>
          <span className="block font-semibold">Save files automatically</span>
          <span className="block text-muted">When you open a subject, its files are saved on this phone.</span>
        </span>
        <input type="checkbox" className="h-5 w-5 accent-ink" checked={autoSave} onChange={toggleAutoSave} />
      </label>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-ok">{notice}</p>}
      {loading && <Spinner label="Loading resources" />}

      {!loading && !error && blocks.length === 0 && (
        <EmptyState
          title="No resources yet"
          description="Teacher guides, text books and note books for your grade will appear here."
        />
      )}

      <div className="space-y-3">
        {blocks.map((b) => (
          <Card key={b.key} className="space-y-3">
            <p className="font-display text-lg font-bold uppercase tracking-wide">{b.name}</p>

            <div className="space-y-2">
              {CATEGORIES.map((c) => {
                const items = b.items.filter((m) => m.category === c);
                const selected = open?.key === b.key && open.category === c;

                if (items.length === 0) {
                  return (
                    <div key={c} className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-muted">
                      <span>{categoryInfo[c].short} · {categoryInfo[c].label}</span>
                      <span>None yet</span>
                    </div>
                  );
                }

                return (
                  <div key={c} className="space-y-2">
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleCategory(b.key, c)}
                      className={`flex w-full min-h-[44px] items-center justify-between rounded-lg border px-3 py-2 text-left text-sm font-semibold ${
                        selected ? "border-ink bg-ink text-white" : "border-line bg-white text-ink"
                      }`}
                    >
                      <span>{categoryInfo[c].short} · {categoryInfo[c].label}</span>
                      <span>{items.length} file{items.length === 1 ? "" : "s"}</span>
                    </button>

                    {selected && (
                      <div ref={fileListRef} className="scroll-mt-4 space-y-3">
                        {items.map((m) => renderFile(m))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
