import { useEffect, useMemo, useRef, useState } from "react";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import { cleanSubjectName } from "@/modules/academics/subjectPicker";
import { getMyProfile } from "@/modules/profile/profileService";
import {
  CATEGORIES, categoryInfo, formatSize, listMyMaterials, readMaterial,
  type MaterialCategory, type StudentMaterial,
} from "@/modules/resources/materialService";
import { downloadWithProgress } from "@/modules/resources/downloadWithProgress";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

interface SubjectBlock {
  key: string;
  name: string;
  items: StudentMaterial[];
}

interface DownloadState {
  id: string;
  percent: number | null;
  loaded: number;
}

// Circular progress ring with the percentage in the middle.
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
      aria-label="Download progress"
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

export default function StudentResourcesPage() {
  const [materials, setMaterials] = useState<StudentMaterial[]>([]);
  const [placement, setPlacement] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [open, setOpen] = useState<{ key: string; category: MaterialCategory } | null>(null);
  const [download, setDownload] = useState<DownloadState | null>(null);
  const [readingId, setReadingId] = useState<string | null>(null);

  // Scrolls the file list into view when a category is tapped.
  const fileListRef = useRef<HTMLDivElement | null>(null);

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

  // Scroll the opened file list into view after it renders.
  useEffect(() => {
    if (open && fileListRef.current) {
      fileListRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [open]);

  const toggle = (key: string, category: MaterialCategory) => {
    const same = open?.key === key && open.category === category;
    setOpen(same ? null : { key, category });
    setNotice(null);
  };

  const startDownload = async (m: StudentMaterial) => {
    setError(null);
    setNotice(null);
    setDownload({ id: m.id, percent: 0, loaded: 0 });
    try {
      await downloadWithProgress(m, (percent, loaded) => setDownload({ id: m.id, percent, loaded }));
      setNotice(`${m.file_name} was saved to your Downloads.`);
    } catch (e) {
      setError(msg(e));
    } finally {
      setDownload(null);
    }
  };

  const startRead = async (m: StudentMaterial) => {
    setError(null);
    setReadingId(m.id);
    try {
      await readMaterial(m);
    } catch (e) {
      setError(msg(e));
    } finally {
      setReadingId(null);
    }
  };

  const downloadingAny = download !== null;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Learning resources</h1>
        {placement && <p className="text-sm text-muted">{placement}</p>}
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-ok">{notice}</p>}
      {loading && <Spinner label="Loading resources" />}

      {!loading && !error && blocks.length === 0 && (
        <EmptyState
          title="No resources yet"
          description="Teacher guides, text books and note books for your grade will appear here."
        />
      )}

      {/* One card per subject. The files open right under the subject the student tapped. */}
      <div className="space-y-3">
        {blocks.map((b) => {
          const isOpenSubject = open?.key === b.key;
          return (
            <div key={b.key} className="space-y-3">
              <Card className="space-y-3">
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
                        onClick={() => toggle(b.key, c)}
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

              {/* Files for this subject appear directly below its card */}
              {isOpenSubject && open && (
                <div ref={fileListRef} className="space-y-3 scroll-mt-4">
                  <h2 className="text-base font-bold text-ink">
                    {b.name} · {categoryInfo[open.category].label}
                  </h2>

                  {b.items
                    .filter((m) => m.category === open.category)
                    .map((m) => {
                      const isDownloading = download?.id === m.id;
                      return (
                        <Card key={m.id} className="space-y-3">
                          <div className="min-w-0">
                            <p className="font-semibold">{m.title}</p>
                            <p className="truncate text-sm text-muted">
                              {m.file_name} · {formatSize(m.file_size_bytes)}
                            </p>
                            {!m.can_read && (
                              <p className="mt-1 text-xs font-semibold text-muted">Download to read this file</p>
                            )}
                          </div>

                          {isDownloading && download && (
                            <div className="flex items-center gap-4 rounded-lg bg-page p-3">
                              <ProgressRing percent={download.percent} />
                              <div className="min-w-0 text-sm">
                                <p className="font-semibold text-text">Downloading…</p>
                                <p className="text-muted">
                                  {formatSize(download.loaded)}
                                  {m.file_size_bytes ? ` of ${formatSize(m.file_size_bytes)}` : ""}
                                </p>
                              </div>
                            </div>
                          )}

                          <div className="flex flex-wrap gap-2">
                            {m.can_read && (
                              <button
                                type="button"
                                onClick={() => startRead(m)}
                                disabled={readingId === m.id || downloadingAny}
                                className="rounded-lg border border-ink px-4 py-2 text-sm font-semibold text-ink hover:bg-ink hover:text-white disabled:opacity-60"
                              >
                                {readingId === m.id ? "Opening…" : "Read"}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => startDownload(m)}
                              disabled={downloadingAny}
                              className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                            >
                              {isDownloading ? "Downloading…" : "Download"}
                            </button>
                          </div>
                        </Card>
                      );
                    })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
