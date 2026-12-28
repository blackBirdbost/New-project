
import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import {
  listOfferings,
  type Offering,
} from "@/modules/academics/academicsService";
import {
  COMMON,
  gradeOptions,
  streamOptions,
  subjectOptions,
} from "@/modules/academics/subjectPicker";
import {
  CATEGORIES,
  categoryInfo,
  deleteMaterial,
  formatSize,
  isDbbytePath,
  listOfferingMaterials,
  MAX_PDF_BYTES,
  replaceMaterialFile,
  setMaterialPublished,
  setMaterialReadable,
  uploadMaterial,
  type AdminMaterial,
  type MaterialCategory,
} from "@/modules/resources/materialService";
import { fetchMaterialBlob } from "@/modules/resources/secureFetch";

const msg = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong.";

function checkPdf(file: File): string | null {
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    return "Only PDF files can be uploaded.";
  }

  if (file.size > MAX_PDF_BYTES) {
    return "The file must be smaller than 25 MB.";
  }

  if (file.size <= 0) {
    return "The selected PDF is empty.";
  }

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
        <div
          className="h-full rounded-full bg-ink transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>

      <p className="text-xs text-muted">
        {percent < 100
          ? `Uploading to DBByte… ${percent}%`
          : "Saving resource details…"}
      </p>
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
  const [fileKeyNo, setFileKeyNo] = useState(0);

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [replaceProgress, setReplaceProgress] = useState(0);
  const [replaceKeyNo, setReplaceKeyNo] = useState(0);

  // Load available grade, stream and subject offerings.
  useEffect(() => {
    let active = true;

    listOfferings()
      .then((rows) => {
        if (active) setOfferings(rows);
      })
      .catch((e) => {
        if (active) setError(msg(e));
      })
      .finally(() => {
        if (active) setLoadingOfferings(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const grades = useMemo(
    () => gradeOptions(offerings),
    [offerings]
  );

  const streams = useMemo(
    () =>
      grade
        ? streamOptions(offerings, Number(grade))
        : [],
    [offerings, grade]
  );

  const subjects = useMemo(
    () =>
      grade && streamKey
        ? subjectOptions(offerings, Number(grade), streamKey)
        : [],
    [offerings, grade, streamKey]
  );

  const needsStream = Number(grade) >= 11;

  const chosenSubject = subjects.find(
    (subject) => subject.offeringId === offeringId
  );

  // Load materials whenever the selected subject changes.
  useEffect(() => {
    if (!offeringId) {
      setMaterials([]);
      setLoadingMaterials(false);
      return;
    }

    let active = true;

    setLoadingMaterials(true);

    listOfferingMaterials(offeringId)
      .then((rows) => {
        if (active) setMaterials(rows);
      })
      .catch((e) => {
        if (active) setError(msg(e));
      })
      .finally(() => {
        if (active) setLoadingMaterials(false);
      });

    return () => {
      active = false;
    };
  }, [offeringId]);

  const resetUpload = () => {
    setTitle("");
    setFile(null);
    setFileKeyNo((current) => current + 1);
    setProgress(0);
  };

  const chooseGrade = (value: string) => {
    setGrade(value);
    setStreamKey(
      value && Number(value) <= 10 ? COMMON : ""
    );
    setOfferingId("");
    setCategory("");
    resetUpload();
    setError(null);
    setNotice(null);
  };

  const chooseStream = (value: string) => {
    setStreamKey(value);
    setOfferingId("");
    setCategory("");
    resetUpload();
    setError(null);
    setNotice(null);
  };

  const chooseSubject = (value: string) => {
    setOfferingId(value);
    setCategory("");
    resetUpload();
    setError(null);
    setNotice(null);
  };

  const chooseCategory = (value: MaterialCategory) => {
    setCategory(value);
    resetUpload();
    setError(null);
    setNotice(null);
  };

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] ?? null;

    setError(null);
    setNotice(null);

    if (!selectedFile) {
      setFile(null);
      return;
    }

    const problem = checkPdf(selectedFile);

    if (problem) {
      setError(problem);
      setFile(null);
      setFileKeyNo((current) => current + 1);
      return;
    }

    setFile(selectedFile);

    if (!title.trim()) {
      setTitle(
        selectedFile.name
          .replace(/\.pdf$/i, "")
          .replace(/[_-]+/g, " ")
      );
    }
  };

  // Upload a new PDF directly to DBByte.
  const upload = async () => {
    if (!offeringId || !category || !file || busy) {
      return;
    }

    if (title.trim().length < 2) {
      setError("Enter a title for this file.");
      return;
    }

    const problem = checkPdf(file);

    if (problem) {
      setError(problem);
      return;
    }

    setBusy(true);
    setProgress(0);
    setError(null);
    setNotice(null);

    const savedTitle = title.trim();
    const label = categoryInfo[category].label;

    try {
      const saved = await uploadMaterial({
        offeringId,
        category,
        title: savedTitle,
        file,
        onProgress: setProgress,
      });

      setMaterials((previous) => [
        saved,
        ...previous,
      ]);

      setNotice(
        `"${savedTitle}" was uploaded to DBByte under ${label}.`
      );

      resetUpload();
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  // Replace a PDF without deleting the previous stored file.
  const onReplace = async (
    material: AdminMaterial,
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFile = event.target.files?.[0] ?? null;

    setReplaceKeyNo((current) => current + 1);

    if (!selectedFile || replacingId !== null) {
      return;
    }

    const problem = checkPdf(selectedFile);

    if (problem) {
      setError(problem);
      return;
    }

    const confirmed = window.confirm(
      `Replace the PDF in "${material.title}" with "${selectedFile.name}"? The new file will be stored in DBByte.`
    );

    if (!confirmed) {
      return;
    }

    setReplacingId(material.id);
    setReplaceProgress(0);
    setError(null);
    setNotice(null);

    try {
      const updated = await replaceMaterialFile(
        material,
        selectedFile,
        setReplaceProgress
      );

      setMaterials((previous) =>
        previous.map((item) =>
          item.id === material.id ? updated : item
        )
      );

      setNotice(
        `"${material.title}" now uses ${selectedFile.name}. The previous PDF has not been deleted.`
      );
    } catch (e) {
      setError(msg(e));
    } finally {
      setReplacingId(null);
    }
  };

  // Show or hide a resource from students.
  const togglePublish = async (material: AdminMaterial) => {
    setError(null);
    setNotice(null);

    try {
      const nextValue = !material.is_published;

      await setMaterialPublished(material.id, nextValue);

      setMaterials((previous) =>
        previous.map((item) =>
          item.id === material.id
            ? { ...item, is_published: nextValue }
            : item
        )
      );
    } catch (e) {
      setError(msg(e));
    }
  };

  // Control whether students can read the PDF inside the application.
  const toggleRead = async (material: AdminMaterial) => {
    setError(null);
    setNotice(null);

    try {
      const nextValue = !material.can_read;

      await setMaterialReadable(material.id, nextValue);

      setMaterials((previous) =>
        previous.map((item) =>
          item.id === material.id
            ? { ...item, can_read: nextValue }
            : item
        )
      );

      setNotice(
        nextValue
          ? `Students can now read "${material.title}" in the app.`
          : `Students can download "${material.title}" but cannot read it in the app.`
      );
    } catch (e) {
      setError(msg(e));
    }
  };

  // Delete the resource record.
  const remove = async (material: AdminMaterial) => {
    const confirmed = window.confirm(
      `Delete "${material.title}"? Students will no longer see it.`
    );

    if (!confirmed) return;

    setError(null);
    setNotice(null);

    try {
      await deleteMaterial(material);

      setMaterials((previous) =>
        previous.filter((item) => item.id !== material.id)
      );

      if (isDbbytePath(material.file_path)) {
        setNotice(
          `"${material.title}" was removed from the app. Its PDF remains in DBByte.`
        );
      } else {
        setNotice(
          `"${material.title}" was removed from the app.`
        );
      }
    } catch (e) {
      setError(msg(e));
    }
  };

  // Open PDFs through the secure server endpoint.
  // This supports both DBByte and older Supabase PDFs.
  const openFile = async (material: AdminMaterial) => {
    setError(null);
    setNotice(null);

    const newWindow = window.open("", "_blank");

    try {
      const blob = await fetchMaterialBlob(
        material.file_path,
        material.file_size_bytes
      );

      const objectUrl = URL.createObjectURL(blob);

      if (newWindow) {
        newWindow.location.href = objectUrl;
      } else {
        window.location.href = objectUrl;
      }

      window.setTimeout(() => {
        URL.revokeObjectURL(objectUrl);
      }, 10 * 60 * 1000);
    } catch (e) {
      newWindow?.close();
      setError(msg(e));
    }
  };

  const countFor = (value: MaterialCategory) =>
    materials.filter(
      (material) => material.category === value
    ).length;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">
          Learning resources
        </h1>

        <p className="text-muted">
          New PDFs are uploaded directly to DBByte.
          Students can preview, read, download and save
          available resources offline. Use Read on or Read off
          to control reading access.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad"
        >
          {error}
        </p>
      )}

      {notice && (
        <p
          role="status"
          className="rounded-lg bg-green-50 px-3 py-2 text-sm text-ok"
        >
          {notice}
        </p>
      )}

      {loadingOfferings ? (
        <Spinner label="Loading subjects" />
      ) : (
        <>
          <Card className="space-y-4">
            <h2 className="text-lg font-bold">
              1. Grade
            </h2>

            <label className="block text-sm font-semibold">
              Grade

              <select
                className={inputClass}
                value={grade}
                disabled={busy || replacingId !== null}
                onChange={(event) =>
                  chooseGrade(event.target.value)
                }
              >
                <option value="">Select a grade</option>

                {grades.map((value) => (
                  <option key={value} value={value}>
                    Grade {value}
                  </option>
                ))}
              </select>
            </label>
          </Card>

          {needsStream && (
            <Card className="space-y-4">
              <h2 className="text-lg font-bold">
                2. Stream
              </h2>

              <label className="block text-sm font-semibold">
                Stream

                <select
                  className={inputClass}
                  value={streamKey}
                  disabled={!grade || busy || replacingId !== null}
                  onChange={(event) =>
                    chooseStream(event.target.value)
                  }
                >
                  <option value="">Select a stream</option>

                  {streams
                    .filter((stream) => stream.key !== COMMON)
                    .map((stream) => (
                      <option
                        key={stream.key}
                        value={stream.key}
                      >
                        {stream.label}
                      </option>
                    ))}
                </select>
              </label>
            </Card>
          )}

          <Card className="space-y-4">
            <h2 className="text-lg font-bold">
              {needsStream ? "3" : "2"}. Subject
            </h2>

            <label className="block text-sm font-semibold">
              Subject

              <select
                className={inputClass}
                value={offeringId}
                disabled={
                  !streamKey ||
                  busy ||
                  replacingId !== null
                }
                onChange={(event) =>
                  chooseSubject(event.target.value)
                }
              >
                <option value="">
                  {streamKey
                    ? "Select a subject"
                    : "Choose a grade first"}
                </option>

                {subjects.map((subject) => (
                  <option
                    key={subject.offeringId}
                    value={subject.offeringId}
                  >
                    {subject.label}
                  </option>
                ))}
              </select>
            </label>

            {chosenSubject && (
              <p className="rounded-lg bg-ink-tint px-3 py-2 text-sm">
                Grade {grade}
                {needsStream && streamKey !== COMMON
                  ? ` · ${streamKey}`
                  : ""}
                {" · "}
                <span className="font-semibold">
                  {chosenSubject.label}
                </span>
              </p>
            )}
          </Card>

          {chosenSubject && (
            <Card className="space-y-4">
              <h2 className="text-lg font-bold">
                {needsStream ? "4" : "3"}. Material type
              </h2>

              <div className="grid grid-cols-3 gap-2">
                {CATEGORIES.map((value) => (
                  <button
                    key={value}
                    type="button"
                    disabled={busy || replacingId !== null}
                    aria-pressed={category === value}
                    onClick={() => chooseCategory(value)}
                    className={`min-h-[64px] rounded-lg border px-2 py-3 text-center ${
                      category === value
                        ? "border-ink bg-ink text-white"
                        : "border-line bg-white"
                    }`}
                  >
                    <span className="block text-sm font-bold">
                      {categoryInfo[value].label}
                    </span>

                    <span
                      className={`block text-xs ${
                        category === value
                          ? "text-white/80"
                          : "text-muted"
                      }`}
                    >
                      {countFor(value)} file
                      {countFor(value) === 1 ? "" : "s"}
                    </span>
                  </button>
                ))}
              </div>
            </Card>
          )}

          {chosenSubject && category && (
            <Card className="space-y-4">
              <h2 className="text-lg font-bold">
                {needsStream ? "5" : "4"}. Upload{" "}
                {categoryInfo[category].label} file
              </h2>

              <label className="block text-sm font-semibold">
                Title

                <input
                  className={inputClass}
                  value={title}
                  disabled={busy || replacingId !== null}
                  onChange={(event) =>
                    setTitle(event.target.value)
                  }
                />
              </label>

              <label className="block text-sm font-semibold">
                PDF file (up to 25 MB)

                <input
                  key={fileKeyNo}
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={onFile}
                  disabled={busy || replacingId !== null}
                  className="mt-1 block w-full text-sm"
                />
              </label>

              {file && !busy && (
                <p className="text-sm text-muted">
                  Selected: {file.name} · {formatSize(file.size)}
                </p>
              )}

              {busy && (
                <ProgressBar percent={progress} />
              )}

              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={
                    busy ||
                    replacingId !== null ||
                    !file ||
                    title.trim().length < 2
                  }
                  onClick={upload}
                >
                  {busy ? "Uploading…" : "Upload to DBByte"}
                </Button>

                <Button
                  variant="secondary"
                  disabled={busy || replacingId !== null}
                  onClick={resetUpload}
                >
                  Clear
                </Button>
              </div>
            </Card>
          )}

          {offeringId && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold">
                Uploaded for{" "}
                {chosenSubject?.label ?? "this subject"}
              </h2>

              {loadingMaterials && (
                <Spinner label="Loading files" />
              )}

              {!loadingMaterials &&
                materials.length === 0 && (
                  <EmptyState
                    title="No files yet"
                    description="Uploaded guides, text books and note books will be listed here."
                  />
                )}

              {!loadingMaterials &&
                CATEGORIES.map((value) => {
                  const list = materials.filter(
                    (material) =>
                      material.category === value
                  );

                  if (list.length === 0) return null;

                  return (
                    <div
                      key={value}
                      className="space-y-2"
                    >
                      <p className="text-sm font-bold text-muted">
                        {categoryInfo[value].label} ({list.length})
                      </p>

                      {list.map((material) => (
                        <Card
                          key={material.id}
                          className="space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-semibold">
                                {material.title}
                              </p>

                              <p className="truncate text-sm text-muted">
                                {material.file_name}
                                {material.file_size_bytes
                                  ? ` · ${formatSize(material.file_size_bytes)}`
                                  : ""}
                              </p>

                              <p className="text-xs text-muted">
                                {isDbbytePath(material.file_path)
                                  ? "Stored in DBByte"
                                  : "Stored in Supabase (older file)"}
                              </p>
                            </div>

                            <div className="flex shrink-0 flex-col items-end gap-1 text-xs font-semibold">
                              <span
                                className={
                                  material.is_published
                                    ? "text-ok"
                                    : "text-muted"
                                }
                              >
                                {material.is_published
                                  ? "Visible"
                                  : "Hidden"}
                              </span>

                              <span
                                className={
                                  material.can_read
                                    ? "text-ink"
                                    : "text-muted"
                                }
                              >
                                {material.can_read
                                  ? "Read on"
                                  : "Read off"}
                              </span>
                            </div>
                          </div>

                          {replacingId === material.id && (
                            <ProgressBar
                              percent={replaceProgress}
                            />
                          )}

                          <div className="flex flex-wrap gap-2">
                            <Button
                              variant="secondary"
                              onClick={() => openFile(material)}
                            >
                              Open
                            </Button>

                            <Button
                              variant="secondary"
                              disabled={
                                busy || replacingId !== null
                              }
                              onClick={() =>
                                toggleRead(material)
                              }
                            >
                              {material.can_read
                                ? "Turn read off"
                                : "Turn read on"}
                            </Button>

                            <label
                              className={`inline-flex min-h-[44px] cursor-pointer items-center rounded-lg border border-ink px-4 py-2 text-sm font-semibold text-ink hover:bg-ink hover:text-white ${
                                replacingId !== null || busy
                                  ? "pointer-events-none opacity-60"
                                  : ""
                              }`}
                            >
                              {replacingId === material.id
                                ? "Replacing…"
                                : "Replace PDF"}

                              <input
                                key={`${material.id}-${replaceKeyNo}`}
                                type="file"
                                accept="application/pdf,.pdf"
                                className="sr-only"
                                disabled={
                                  replacingId !== null || busy
                                }
                                onChange={(event) =>
                                  onReplace(material, event)
                                }
                              />
                            </label>

                            <Button
                              variant="secondary"
                              disabled={
                                busy || replacingId !== null
                              }
                              onClick={() =>
                                togglePublish(material)
                              }
                            >
                              {material.is_published
                                ? "Hide from students"
                                : "Show to students"}
                            </Button>

                            <Button
                              variant="ghost"
                              disabled={
                                busy || replacingId !== null
                              }
                              onClick={() => remove(material)}
                            >
                              Delete
                            </Button>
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
