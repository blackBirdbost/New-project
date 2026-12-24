import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import { supabase } from "@/integrations/supabase/client";
import { listOfferings, type Offering } from "@/modules/academics/academicsService";
import { gradeOptions, streamOptions, subjectOptions } from "@/modules/academics/subjectPicker";
import { groupByGradeSubject } from "@/modules/academics/groupByGradeSubject";
import type { ImportError } from "@/modules/questions/csv";
import type { QStatus } from "@/modules/questions/questionService";

import { buildPaperRows, paperTemplateCsv } from "../../modules/papers/paperCsv";
import {
  deletePaper, importPaper, listCategories, listPapers, paperGrade, paperStream, paperSubject,
  setPaperStatus, type Category, type PaperRow,
} from "../../modules/papers/paperService";

const msg = (e: unknown): string => (e instanceof Error ? e.message : "Something went wrong.");

const toneFor = (status: string): "warning" | "success" | "danger" =>
  status === "published" ? "success" : status === "archived" ? "danger" : "warning";

export default function PartsPage() {
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [papers, setPapers] = useState<PaperRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [grade, setGrade] = useState("");
  const [streamKey, setStreamKey] = useState("");
  const [offeringId, setOfferingId] = useState("");

  const [category, setCategory] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"published" | "draft">("published");

  const [filename, setFilename] = useState("");
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [errors, setErrors] = useState<ImportError[]>([]);
  const [checked, setChecked] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");

  const loadPapers = async (): Promise<void> => {
    try {
      setPapers(await listPapers());
    } catch (e) {
      setError(msg(e));
    }
  };

  useEffect(() => {
    const load = async () => {
      try {
        const [offeringData, categoryData] = await Promise.all([listOfferings(), listCategories()]);
        setOfferings(offeringData);
        setCategories(categoryData);
        await loadPapers();
      } catch (e) {
        setError(msg(e));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const grades = useMemo(() => gradeOptions(offerings), [offerings]);
  const streams = useMemo(() => (grade ? streamOptions(offerings, Number(grade)) : []), [offerings, grade]);
  const subjects = useMemo(
    () => (grade && streamKey ? subjectOptions(offerings, Number(grade), streamKey) : []),
    [offerings, grade, streamKey]
  );
  const chosenStream = streams.find((s) => s.key === streamKey);
  const chosenSubject = subjects.find((s) => s.offeringId === offeringId);

  const ready = !!grade && !!streamKey && !!offeringId && !!category && title.trim().length > 0;

  const params = { category: Number(category), offeringId, title, description, status };

  const groups = useMemo(
    () =>
      groupByGradeSubject(papers, (p) => ({
        grade: Number(paperGrade(p)),
        stream: paperStream(p) ?? null,
        subject: paperSubject(p),
      })),
    [papers]
  );

  const categoryName = (n: number) => categories.find((c) => c.number === n)?.name ?? "Exam";

  const resetFile = () => {
    setFilename("");
    setRows([]);
    setErrors([]);
    setChecked(false);
    setFileKey((k) => k + 1);
  };

  const chooseGrade = (value: string) => {
    setGrade(value);
    setStreamKey("");
    setOfferingId("");
    resetFile();
  };

  const chooseStream = (value: string) => {
    setStreamKey(value);
    setOfferingId("");
    resetFile();
  };

  const chooseSubject = (value: string) => {
    setOfferingId(value);
    resetFile();
  };

  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob([paperTemplateCsv()], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "examination_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setChecked(false);
    setError(null);
    setNotice(null);

    if (file.size > 3 * 1024 * 1024) {
      setError("The file is larger than 3 MB.");
      return;
    }

    setBusy(true);
    try {
      const built = buildPaperRows(await file.text());
      if (built.fatal) {
        setError(built.fatal);
        return;
      }
      const res = await importPaper(params, built.rows, true);
      setFilename(file.name);
      setRows(built.rows);
      setErrors(res.errors);
      setChecked(true);
    } catch (err) {
      setError(msg(err));
    } finally {
      setBusy(false);
    }
  };

  const confirmImport = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await importPaper(params, rows, false);
      if (res.status === "completed") {
        setNotice(
          `"${title.trim()}" was added with ${res.total} questions. ${
            status === "published" ? "Students can see it now." : "It is saved as a draft."
          }`
        );
        setTitle("");
        setDescription("");
        resetFile();
        await loadPapers();
      } else {
        setErrors(res.errors);
      }
    } catch (err) {
      setError(msg(err));
    } finally {
      setBusy(false);
    }
  };

  const act = async (fn: () => Promise<void>) => {
    setError(null);
    setNotice(null);
    try {
      await fn();
      await loadPapers();
    } catch (e) {
      setError(msg(e));
    }
  };

  const startRename = (p: PaperRow) => {
    setRenameId(p.id);
    setRenameText(p.title);
    setError(null);
    setNotice(null);
  };

  const cancelRename = () => {
    setRenameId(null);
    setRenameText("");
  };

  const saveRename = async (p: PaperRow) => {
    const next = renameText.trim();
    if (next.length < 2) {
      setError("Enter a title with at least 2 characters.");
      return;
    }
    if (next === p.title.trim()) {
      cancelRename();
      return;
    }
    setBusy(true);
    await act(async () => {
      const { error: rpcError } = await supabase.rpc("paper_admin_rename", { _paper: p.id, _title: next });
      if (rpcError) throw new Error(rpcError.message);
      setNotice(`Renamed to "${next}".`);
      cancelRename();
    });
    setBusy(false);
  };

  const setMany = async (list: PaperRow[], next: "published" | "draft") => {
    const targets = list.filter((p) => p.status !== "archived" && p.status !== next);
    if (targets.length === 0) {
      setNotice(next === "published" ? "Everything here is already visible." : "Everything here is already hidden.");
      return;
    }
    const verb = next === "published" ? "Show" : "Hide";
    if (!window.confirm(`${verb} ${targets.length} exam${targets.length === 1 ? "" : "s"} for students?`)) return;
    await act(async () => {
      for (const p of targets) {
        await setPaperStatus(p.id, next as QStatus);
      }
      setNotice(`${targets.length} exam${targets.length === 1 ? "" : "s"} ${next === "published" ? "shown" : "hidden"}.`);
    });
  };

  const preview = rows.slice(0, 3).map((r) => String(r.question ?? ""));

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Examinations</h1>
        <p className="text-muted">
          Upload an exam paper for a grade and subject. Each upload becomes its own titled exam for students.
        </p>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-ok">{notice}</p>}

      <Card className="space-y-4">
        <h2 className="text-lg font-bold">1. Grade</h2>
        <label className="block text-sm font-semibold">
          Grade
          <select className={inputClass} value={grade} onChange={(e) => chooseGrade(e.target.value)}>
            <option value="">Select a grade</option>
            {grades.map((g) => (
              <option key={g} value={g}>Grade {g}</option>
            ))}
          </select>
        </label>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-bold">2. Stream</h2>
        <label className="block text-sm font-semibold">
          Stream
          <select className={inputClass} value={streamKey} disabled={!grade} onChange={(e) => chooseStream(e.target.value)}>
            <option value="">{grade ? "Select a stream" : "Choose a grade first"}</option>
            {streams.map((s) => (
              <option key={s.key} value={s.key}>{s.label}</option>
            ))}
          </select>
        </label>
        {grade && streams.length === 0 && (
          <p className="text-sm text-muted">No streams are set up for this grade yet.</p>
        )}
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-bold">3. Subject</h2>
        <label className="block text-sm font-semibold">
          Subject
          <select className={inputClass} value={offeringId} disabled={!streamKey} onChange={(e) => chooseSubject(e.target.value)}>
            <option value="">{streamKey ? "Select a subject" : "Choose a stream first"}</option>
            {subjects.map((s) => (
              <option key={s.offeringId} value={s.offeringId}>{s.label}</option>
            ))}
          </select>
        </label>
        {streamKey && subjects.length === 0 && (
          <p className="text-sm text-muted">No subjects are set up for this stream yet.</p>
        )}
        {chosenSubject && chosenStream && (
          <p className="rounded-lg bg-ink-tint px-3 py-2 text-sm">
            Grade {grade} · {chosenStream.label} · <span className="font-semibold">{chosenSubject.label}</span>
          </p>
        )}
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-bold">4. Exam type</h2>
        <div className="grid grid-cols-2 gap-2">
          {categories.map((c) => (
            <button
              key={c.number}
              aria-pressed={category === String(c.number)}
              onClick={() => {
                setCategory(String(c.number));
                resetFile();
              }}
              className={`rounded-xl border px-3 py-3 text-left font-display font-bold min-h-[52px] ${
                category === String(c.number) ? "border-ink bg-ink-tint text-ink-dark" : "border-line bg-white"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
        {categories.length === 0 && !loading && (
          <p className="text-sm text-muted">No exam types found. Add them in the database first.</p>
        )}
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-bold">5. Title and visibility</h2>

        <label className="block text-sm font-semibold">
          Title of this exam
          <input
            className={inputClass}
            value={title}
            placeholder="For example: Chapter 1 to 3 Quiz"
            onChange={(e) => {
              setTitle(e.target.value);
              resetFile();
            }}
          />
        </label>

        <label className="block text-sm font-semibold">
          Short description (optional)
          <textarea className={inputClass} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>

        <div>
          <p className="text-sm font-semibold">Show to students</p>
          <div className="mt-1 grid grid-cols-2 gap-2">
            {([["published", "Publish now"], ["draft", "Keep as draft"]] as const).map(([value, label]) => (
              <button
                key={value}
                aria-pressed={status === value}
                onClick={() => setStatus(value)}
                className={`rounded-lg border py-2.5 font-semibold min-h-[44px] ${
                  status === value ? "border-ink bg-ink text-white" : "border-line bg-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-bold">6. Upload the questions</h2>

        <p className="text-sm text-muted">
          Columns: Question, Option_A, Option_B, Option_C, Option_D, Correct_Answer (A, B, C or D), Answer (the correct
          option's text), Explanation (why it is correct), Question_Type (mcq). Up to 500 questions.
        </p>

        <Button variant="secondary" onClick={downloadTemplate}>Download template</Button>

        <input
          key={fileKey}
          type="file"
          accept=".csv,text/csv"
          disabled={!ready || busy}
          onChange={onFile}
          className="block w-full text-sm"
        />

        {!ready && <p className="text-sm text-muted">Complete steps 1 to 5 first.</p>}
        {busy && <p className="text-sm text-muted">Working...</p>}

        {checked && (
          <div className="space-y-3">
            <p className="font-semibold">
              {filename}: {rows.length} questions, {rows.length - errors.length} valid, {errors.length} with errors
            </p>

            {errors.length > 0 ? (
              <>
                <p className="text-sm text-bad">Nothing was imported. Fix these rows in your file and upload it again.</p>
                <ul className="max-h-72 space-y-1 overflow-y-auto rounded-lg border border-line p-3 text-sm">
                  {errors.slice(0, 100).map((er, i) => (
                    <li key={i}>
                      <span className="font-semibold">Row {er.row}:</span> {er.message}
                    </li>
                  ))}
                  {errors.length > 100 && <li className="text-muted">...and {errors.length - 100} more</li>}
                </ul>
              </>
            ) : (
              <>
                <p className="text-sm text-ok">All rows are valid. First questions in the file:</p>
                <ol className="list-decimal space-y-1 pl-5 text-sm">
                  {preview.map((s, i) => (
                    <li key={i} className="line-clamp-2">{s}</li>
                  ))}
                </ol>
              </>
            )}

            <div className="flex flex-wrap gap-2">
              <Button disabled={busy || errors.length > 0 || !ready} onClick={confirmImport}>
                Save {rows.length} questions as "{title.trim()}"
              </Button>
              <Button variant="secondary" disabled={busy} onClick={resetFile}>Cancel</Button>
            </div>
          </div>
        )}
      </Card>

      <section className="space-y-4">
        <h2 className="text-lg font-bold">Uploaded examinations</h2>

        {loading && <Spinner label="Loading" />}

        {!loading && papers.length === 0 && (
          <EmptyState title="Nothing uploaded yet" description="Your uploaded examinations will be listed here by grade and subject." />
        )}

        {groups.map((g) => (
          <div key={g.grade} className="space-y-3 rounded-2xl border border-line bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-xl font-bold">
                Grade {g.grade} <span className="text-sm font-normal text-muted">({g.total} exams)</span>
              </p>
              <div className="flex gap-2">
                <Button variant="secondary" disabled={busy} onClick={() => setMany(g.subjects.flatMap((s) => s.items), "published")}>
                  Show all in grade
                </Button>
                <Button variant="ghost" disabled={busy} onClick={() => setMany(g.subjects.flatMap((s) => s.items), "draft")}>
                  Hide all in grade
                </Button>
              </div>
            </div>

            {g.subjects.map((s) => (
              <div key={s.key} className="space-y-2 border-t border-line pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">
                    {s.subject}
                    {s.stream ? <span className="font-normal text-muted"> · {s.stream}</span> : null}
                    <span className="font-normal text-muted"> ({s.items.length})</span>
                  </p>
                  <div className="flex gap-2">
                    <Button variant="secondary" disabled={busy} onClick={() => setMany(s.items, "published")}>Show all</Button>
                    <Button variant="ghost" disabled={busy} onClick={() => setMany(s.items, "draft")}>Hide all</Button>
                  </div>
                </div>

                {s.items.map((p) => (
                  <Card key={p.id} className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        {renameId === p.id ? (
                          <div className="space-y-2">
                            <input
                              className={inputClass}
                              value={renameText}
                              maxLength={150}
                              autoFocus
                              disabled={busy}
                              onChange={(e) => setRenameText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") void saveRename(p);
                                if (e.key === "Escape") cancelRename();
                              }}
                            />
                            <div className="flex flex-wrap gap-2">
                              <Button disabled={busy || renameText.trim().length < 2} onClick={() => saveRename(p)}>
                                Save title
                              </Button>
                              <Button variant="secondary" disabled={busy} onClick={cancelRename}>Cancel</Button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="font-display text-base font-bold">{p.title}</p>
                            <p className="text-sm text-muted">
                              {categoryName(p.category_number)} · {p.question_count} questions
                            </p>
                          </>
                        )}
                      </div>
                      <Badge tone={toneFor(p.status)}>{p.status}</Badge>
                    </div>

                    {p.description && <p className="text-sm">{p.description}</p>}

                    {renameId !== p.id && (
                      <div className="flex flex-wrap gap-2">
                        <Button variant="secondary" disabled={busy} onClick={() => startRename(p)}>Rename</Button>

                        {p.status === "published" ? (
                          <Button variant="secondary" onClick={() => act(() => setPaperStatus(p.id, "draft" as QStatus))}>
                            Unpublish
                          </Button>
                        ) : p.status !== "archived" ? (
                          <Button onClick={() => act(() => setPaperStatus(p.id, "published" as QStatus))}>Publish</Button>
                        ) : (
                          <Button variant="secondary" onClick={() => act(() => setPaperStatus(p.id, "draft" as QStatus))}>
                            Restore as draft
                          </Button>
                        )}

                        {p.status !== "archived" && (
                          <Button
                            variant="ghost"
                            onClick={() => {
                              if (window.confirm(`Archive "${p.title}"? Students will no longer see it.`)) {
                                void act(() => setPaperStatus(p.id, "archived" as QStatus));
                              }
                            }}
                          >
                            Archive
                          </Button>
                        )}

                        <Button
                          variant="ghost"
                          onClick={() => {
                            if (window.confirm(`Delete "${p.title}" and all its questions? This cannot be undone.`)) {
                              void act(() => deletePaper(p.id));
                            }
                          }}
                        >
                          Delete
                        </Button>
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            ))}
          </div>
        ))}
      </section>
    </div>
  );
}
