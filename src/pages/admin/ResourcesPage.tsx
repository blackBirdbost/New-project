import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import ExternalLinkForm from "@/components/admin/ExternalLinkForm";
import { listOfferings, type Offering } from "@/modules/academics/academicsService";
import { COMMON, gradeOptions, streamOptions, subjectOptions } from "@/modules/academics/subjectPicker";
import {
  CATEGORIES, categoryInfo, deleteMaterial, formatSize, getMaterialUrl, listOfferingMaterials,
  MAX_PDF_BYTES, replaceMaterialFile, setMaterialPublished, setMaterialReadable, uploadMaterial,
  type AdminMaterial, type MaterialCategory,
} from "@/modules/resources/materialService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

function checkPdf(f: File): string | null {
  if (!f.name.toLowerCase().endsWith(".pdf")) return "Only PDF files can be uploaded.";
  if (f.size > MAX_PDF_BYTES) return "The file must be smaller than 25 MB.";
  return null;
}

function ProgressBar({ percent }: { percent: number }) {
  return (
    <div className="space-y-1">
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-line"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div className="h-full rounded-full bg-ink transition-all" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-xs text-muted">{percent < 100 ? `Uploading… ${percent}%` : "Saving…"}</p>
    </div>
  );
}

export default function ResourcesPage() {
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [loadingOfferings, setLoadingOfferings] = useState(true);

  const [grade, setGrade] = useState("");
  const [streamKey, setStreamKey] = useState("");
  const [offeringId, setOfferingId] = useState("");
  const [category, setCategory] = useState<MaterialCategory | "">("");

  const [materials, setMaterials] = useState<AdminMaterial[]>([]);
  const [loadingMaterials, setLoadingMaterials] = useState(false);

  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [replaceProgress, setReplaceProgress] = useState(0);
  const [replaceKey, setReplaceKey] = useState(0);

  useEffect(() => {
    listOfferings()
      .then(setOfferings)
      .catch((e) => setError(msg(e)))
      .finally(() => setLoadingOfferings(false));
  }, []);

  const grades = useMemo(() => gradeOptions(offerings), [offerings]);
  const streams = useMemo(() => (grade ? streamOptions(offerings, Number(grade)) : []), [offerings, grade]);
  const subjects = useMemo(
    () => (grade && streamKey ? subjectOptions(offerings, Number(grade), streamKey) : []),
    [offerings, grade, streamKey]
  );
  const needsStream = Number(grade) >= 11;
  const chosenSubject = subjects.find((s) => s.offeringId === offeringId);

  useEffect(() => {
    if (!offeringId) {
      setMaterials([]);
      return;
    }
    let active = true;
    setLoadingMaterials(true);
    listOfferingMaterials(offeringId)
      .then((rows) => { if (active) setMaterials(rows); })
      .catch((e) => { if (active) setError(msg(e)); })
      .finally(() => { if (active) setLoadingMaterials(false); });
    return () => { active = false; };
  }, [offeringId]);

  const resetUpload = () => {
    setTitle("");
    setFile(null);
    setFileKey((k) => k + 1);
    setProgress(0);
  };

  const chooseGrade = (value: string) => {
    setGrade(value);
    setStreamKey(value && Number(value) <= 10 ? COMMON : "");
    setOfferingId("");
    setCategory("");
    resetUpload();
  };

  const chooseStream = (value: string) => {
    setStreamKey(value);
    setOfferingId("");
    setCategory("");
    resetUpload();
  };

  const chooseSubject = (value: string) => {
    setOfferingId(value);
    setCategory("");
    resetUpload();
  };

  const chooseCategory = (c: MaterialCategory) => {
    setCategory(c);
    resetUpload();
    setError(null);
    setNotice(null);
  };

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    setError(null);
    setNotice(null);
    if (!f) {
      setFile(null);
      return;
    }
    const problem = checkPdf(f);
    if (problem) {
      setError(problem);
      setFile(null);
      setFileKey((k) => k + 1);
      return;
    }
    setFile(f);
    if (!title.trim()) {
      setTitle(f.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " "));
    }
  };

  const upload = async () => {
    if (!offeringId || !category || !file || busy) return;
    if (title.trim().length < 2) {
      setError("Enter a title for this file.");
      return;
    }
    setBusy(true);
    setProgress(0);
    setError(null);
    setNotice(null);
    const label = categoryInfo[category].label;
    const savedTitle = title.trim();
    try {
      const saved = await uploadMaterial({
        offeringId,
        category,
        title: savedTitle,
        file,
        onProgress: setProgress,
      });
      setMaterials((prev) => [saved, ...prev]);
      setNotice(`"${savedTitle}" was uploaded to ${label}.`);
      resetUpload();
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const onReplace = async (m: AdminMaterial, e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    setReplaceKey((k) => k + 1);
    if (!f || replacingId) return;
    const problem = checkPdf(f);
    if (problem) {
      setError(problem);
      return;
    }
    if (!window.confirm(`Replace the PDF in "${m.title}" with "${f.name}"? The old file will be removed.`)) return;

    setReplacingId(m.id);
    setReplaceProgress(0);
    setError(null);
    setNotice(null);
    try {
      const updated = await replaceMaterialFile(m, f, setReplaceProgress);
      setMaterials((prev) => prev.map((x) => (x.id === m.id ? updated : x)));
      setNotice(`"${m.title}" now uses ${f.name}.`);
    } catch (err) {
      setError(msg(err));
    } finally {
      setReplacingId(null);
    }
  };

  const togglePublish = async (m: AdminMaterial) => {
    setError(null);
    setNotice(null);
    try {
      await setMaterialPublished(m.id, !m.is_published);
      setMaterials((prev) => prev.map((x) => (x.id === m.id ? { ...x, is_published: !m.is_published } : x)));
    } catch (e) {
      setError(msg(e));
    }
  };

  const toggleRead = async (m: AdminMaterial) => {
    setError(null);
    setNotice(null);
    try {
      await setMaterialReadable(m.id, !m.can_read);
      setMaterials((prev) => prev.map((x) => (x.id === m.id ? { ...x, can_read: !m.can_read } : x)));
      setNotice(
        m.can_read
          ? `Students can download "${m.title}" but cannot read it in the app.`
          : `Students can now read "${m.title}" in the app.`
      );
    } catch (e) {
      setError(msg(e));
    }
  };

  const remove = async (m: AdminMaterial) => {
    if (!window.confirm(`Delete "${m.title}"? Students will no longer see it.`)) return;
    setError(null);
    setNotice(null);
    try {
      await deleteMaterial(m);
      setMaterials((prev) => prev.filter((x) => x.id !== m.id));
    } catch (e) {
      setError(msg(e));
    }
  };

  const preview = async (m: AdminMaterial) => {
    if (m.external_url) {
      window.open(m.external_url, "_blank", "noopener");
      return;
    }
    const w = window.open("", "_blank");
    try {
      const url = await getMaterialUrl(m.file_path);
      if (w) w.location.href = url;
    } catch (e) {
      w?.close();
      setError(msg(e));
    }
  };

  const countFor = (c: MaterialCategory) => materials.filter((m) => m.category === c).length;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Learning resources</h1>
        <p className="text-muted">
          Upload teacher guides, text books and note books, or add a link to a PDF hosted elsewhere. Students can always
          download them. Use Read on or Read off to decide who can read a file in the app.
        </p>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-ok">{notice}</p>}

      {loadingOfferings ? (
        <Spinner label="Loading subjects" />
      ) : (
        <>
          <Card className="space-y-4">
            <h2 className="text-lg font-bold">1. Grade</h2>
            <label className="block text-sm font-semibold">
              Grade
              <select className={inputClass} value={grade} disabled={busy} onChange={(e) => chooseGrade(e.target.value)}>
                <option value="">Select a grade</option>
                {grades.map((g) => (
                  <option key={g} value={g}>Grade {g}</option>
                ))}
              </select>
            </label>
          </Card>

          {needsStream && (
            <Card className="space-y-4">
              <h2 className="text-lg font-bold">2. Stream</h2>
              <label className="block text-sm font-semibold">
                Stream
                <select
                  className={inputClass}
                  value={streamKey}
                  disabled={!grade || busy}
                  onChange={(e) => chooseStream(e.target.value)}
                >
                  <option value="">Select a stream</option>
                  {streams.filter((s) => s.key !== COMMON).map((s) => (
                    <option key={s.key} value={s.key}>{s.label}</option>
                  ))}
                </select>
              </label>
            </Card>
          )}

          <Card className="space-y-4">
            <h2 className="text-lg font-bold">{needsStream ? "3" : "2"}. Subject</h2>
            <label className="block text-sm font-semibold">
              Subject
              <select
                className={inputClass}
                value={offeringId}
                disabled={!streamKey || busy}
                onChange={(e) => chooseSubject(e.target.value)}
              >
                <option value="">{streamKey ? "Select a subject" : "Choose a grade first"}</option>
                {subjects.map((s) => (
                  <option key={s.offeringId} value={s.offeringId}>{s.label}</option>
                ))}
              </select>
            </label>
            {chosenSubject && (
              <p className="rounded-lg bg-ink-tint px-3 py-2 text-sm">
                Grade {grade}
                {needsStream && streamKey !== COMMON ? ` · ${streamKey}` : ""} ·{" "}
                <span className="font-semibold">{chosenSubject.label}</span>
              </p>
            )}
          </Card>

          {chosenSubject && (
            <Card className="space-y-4">
              <h2 className="text-lg font-bold">{needsStream ? "4" : "3"}. Material type</h2>
              <div className="grid grid-cols-3 gap-2">
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    disabled={busy}
                    aria-pressed={category === c}
                    onClick={() => chooseCategory(c)}
                    className={`min-h-[64px] rounded-lg border px-2 py-3 text-center ${
                      category === c ? "border-ink bg-ink text-white" : "border-line bg-white"
                    }`}
                  >
                    <span className="block text-sm font-bold">{categoryInfo[c].label}</span>
                    <span className={`block text-xs ${category === c ? "text-white/80" : "text-muted"}`}>
                      {countFor(c)} file{countFor(c) === 1 ? "" : "s"}
                    </span>
                  </button>
                ))}
              </div>
            </Card>
          )}

          {chosenSubject && category && (
            <ExternalLinkForm
              offeringId={offeringId}
              category={category}
              onSaved={async () => setMaterials(await listOfferingMaterials(offeringId))}
            />
          )}

          {chosenSubject && category && (
            <Card className="space-y-4">
              <h2 className="text-lg font-bold">
                {needsStream ? "5" : "4"}. Upload {categoryInfo[category].label} file
              </h2>

              <label className="block text-sm font-semibold">
                Title
                <input
                  className={inputClass}
                  value={title}
                  disabled={busy}
                  placeholder="For example: Biology Grade 10 Teacher Guide"
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>

              <label className="block text-sm font-semibold">
                PDF file (up to 25 MB)
                <input
                  key={fileKey}
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={onFile}
                  disabled={busy}
                  className="mt-1 block w-full text-sm"
                />
              </label>

              {file && !busy && <p className="text-sm text-muted">Selected: {file.name} · {formatSize(file.size)}</p>}

              {busy && <ProgressBar percent={progress} />}

              <div className="flex flex-wrap gap-2">
                <Button disabled={busy || !file || title.trim().length < 2} onClick={upload}>
                  {busy ? "Uploading…" : "Upload file"}
                </Button>
                <Button variant="secondary" disabled={busy} onClick={resetUpload}>Clear</Button>
              </div>
            </Card>
          )}

          {offeringId && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold">Uploaded for {chosenSubject?.label ?? "this subject"}</h2>

              {loadingMaterials && <Spinner label="Loading files" />}

              {!loadingMaterials && materials.length === 0 && (
                <EmptyState title="No files yet" description="Uploaded guides, text books and note books will be listed here." />
              )}

              {!loadingMaterials && CATEGORIES.map((c) => {
                const list = materials.filter((m) => m.category === c);
                if (list.length === 0) return null;
                return (
                  <div key={c} className="space-y-2">
                    <p className="text-sm font-bold text-muted">{categoryInfo[c].label} ({list.length})</p>

                    {list.map((m) => (
                      <Card key={m.id} className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold">{m.title}</p>
                            <p className="truncate text-sm text-muted">
                              {m.external_url ? "Linked PDF (hosted outside the app)" : m.file_name}
                              {m.file_size_bytes ? ` · ${formatSize(m.file_size_bytes)}` : ""}
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-1 text-xs font-semibold">
                            <span className={m.is_published ? "text-ok" : "text-muted"}>
                              {m.is_published ? "Visible" : "Hidden"}
                            </span>
                            <span className={m.can_read ? "text-ink" : "text-muted"}>
                              {m.can_read ? "Read on" : "Read off"}
                            </span>
                          </div>
                        </div>

                        {replacingId === m.id && <ProgressBar percent={replaceProgress} />}

                        <div className="flex flex-wrap gap-2">
                          <Button variant="secondary" onClick={() => preview(m)}>Open</Button>

                          <Button variant="secondary" onClick={() => toggleRead(m)}>
                            {m.can_read ? "Turn read off" : "Turn read on"}
                          </Button>

                          <label
                            className={`inline-flex min-h-[44px] cursor-pointer items-center rounded-lg border border-ink px-4 py-2 text-sm font-semibold text-ink hover:bg-ink hover:text-white ${
                              replacingId !== null ? "pointer-events-none opacity-60" : ""
                            }`}
                          >
                            {replacingId === m.id ? "Replacing…" : "Replace PDF"}
                            <input
                              key={`${m.id}-${replaceKey}`}
                              type="file"
                              accept="application/pdf,.pdf"
                              className="sr-only"
                              disabled={replacingId !== null}
                              onChange={(e) => onReplace(m, e)}
                            />
                          </label>

                          <Button variant="secondary" onClick={() => togglePublish(m)}>
                            {m.is_published ? "Hide from students" : "Show to students"}
                          </Button>

                          <Button variant="ghost" onClick={() => remove(m)}>Delete</Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                );
              })}
            </section>
          )}
        </>
      )}
    </div>
  );
}
