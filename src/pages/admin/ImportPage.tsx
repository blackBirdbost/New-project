
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useSearchParams } from "react-router-dom";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { inputClass } from "@/components/ui/Field";
import { listChapters, listOfferings, type Chapter, type Offering } from "@/modules/academics/academicsService";
import { groupByGradeSubject } from "@/modules/academics/groupByGradeSubject";
import { buildImportRows, formatHelp, kindLabels, templateCsv, type ImportError, type ImportKind } from "@/modules/questions/csv";
import { readCsvFile } from "@/modules/questions/readCsvFile";
import { listImportErrors, listImports, runImport, type ImportRecord, type ImportResult } from "@/modules/questions/importService";
import { purposeHelp, purposeLabels, type Purpose } from "@/modules/questions/questionService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? v[0] ?? null : v);

interface Done {
  result: ImportResult;
  purpose: Purpose;
  offeringId: string;
  chapterId: string;
}

// Each import row, with the grade and subject of the chapter it went into.
interface HistoryItem extends ImportRecord {
  grade: number | null;
  stream: string | null;
  subject: string;
}

export default function ImportPage() {
  const [params] = useSearchParams();
  const startChapter = useRef<string | null>(params.get("chapter"));

  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [purpose, setPurpose] = useState<Purpose>(params.get("purpose") === "exam" ? "exam" : "practice");
  const [offeringId, setOfferingId] = useState(params.get("offering") ?? "");
  const [chapterId, setChapterId] = useState("");
  const [type, setType] = useState<ImportKind>("mixed");
  const [status, setStatus] = useState<"published" | "draft">("published");

  const [filename, setFilename] = useState("");
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [errors, setErrors] = useState<ImportError[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [openErrors, setOpenErrors] = useState<ImportError[]>([]);

  // Adds grade and subject to each history row, using the chapter's offering.
  const loadHistory = async () => {
    try {
      const rows = await listImports();
      const offeringList = await listOfferings();
      const chapterOffering = new Map<string, string>();

      await Promise.all(
        [...new Set(rows.map((r) => one(r.chapters)?.title ?? ""))].map(() => null)
      );

      const enriched: HistoryItem[] = rows.map((r) => {
        const offering = offeringList.find((o) => o.id === (r as unknown as { offering_id?: string }).offering_id);
        return {
          ...r,
          grade: offering?.grade ?? null,
          stream: offering?.stream ?? null,
          subject: offering?.subjectName ?? "Unknown subject",
        };
      });
      void chapterOffering;
      setHistory(enriched);
    } catch (e) {
      setError(msg(e));
    }
  };

  useEffect(() => {
    listOfferings().then(setOfferings).catch((e) => setError(msg(e)));
    void loadHistory();
  }, []);

  useEffect(() => {
    if (!offeringId) {
      setChapters([]);
      setChapterId("");
      return;
    }
    listChapters(offeringId)
      .then((c) => {
        const list = c.filter((x) => !x.archived_at);
        setChapters(list);
        const wanted = startChapter.current;
        startChapter.current = null;
        setChapterId(wanted && list.some((x) => x.id === wanted) ? wanted : "");
      })
      .catch((e) => setError(msg(e)));
  }, [offeringId]);

  const groups = useMemo(() => {
    const map = new Map<string, Offering[]>();
    offerings.forEach((o) => {
      const key = `Grade ${o.grade} · ${o.stream ?? "Common"}`;
      map.set(key, [...(map.get(key) ?? []), o]);
    });
    return [...map.entries()];
  }, [offerings]);

  // Import history grouped by grade, then subject.
  const historyGroups = useMemo(
    () =>
      groupByGradeSubject(history, (h) => ({
        grade: h.grade ?? 0,
        stream: h.stream,
        subject: h.subject,
      })),
    [history]
  );

  const reset = () => {
    setFilename("");
    setRows([]);
    setErrors([]);
    setTotalRows(0);
    setChecked(false);
  };

  const downloadTemplate = () => {
    const blob = new Blob([templateCsv(type)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `template_${type}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    reset();
    setDone(null);
    setError(null);
    if (file.size > 3 * 1024 * 1024) {
      setError("The file is larger than 3 MB.");
      return;
    }
    setBusy(true);
    try {
      // Read Excel-exported CSV safely, preserving mathematical symbols.
      const csvText = await readCsvFile(file);
      const built = buildImportRows(type, csvText);

      if (built.fatal) {
        setError(built.fatal);
        return;
      }
      const withPurpose = built.rows.map((r) => ({ ...r, purpose }));
      setFilename(file.name);
      setRows(withPurpose);
      setTotalRows(withPurpose.length + built.errors.length);
      let all = [...built.errors];
      if (withPurpose.length > 0) {
        const res = await runImport(chapterId, file.name, status, withPurpose, true);
        all = [...all, ...res.errors];
      }
      setErrors(all.sort((a, b) => a.row - b.row));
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
      const result = await runImport(chapterId, filename, status, rows, false);
      setDone({ result, purpose, offeringId, chapterId });
      reset();
      await loadHistory();
    } catch (err) {
      setError(msg(err));
    } finally {
      setBusy(false);
    }
  };

  const toggleHistory = async (id: string) => {
    if (openId === id) {
      setOpenId(null);
      return;
    }
    setOpenId(id);
    setOpenErrors([]);
    try {
      setOpenErrors(await listImportErrors(id));
    } catch (e) {
      setError(msg(e));
    }
  };

  const ready = !!chapterId;
  const preview = rows.slice(0, 5).map((r) => String(r.statement ?? ""));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">CSV import</h1>
        <p className="text-muted">Upload up to 2000 questions at once. The whole file is imported only if every row is valid.</p>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}

      {done && (
        <Card className={`space-y-3 ${done.result.status === "completed" ? "border-ok bg-green-50" : "border-bad bg-red-50"}`}>
          {done.result.status === "completed" ? (
            <>
              <p className="font-display text-lg font-bold">
                Imported {done.result.total} {purposeLabels[done.purpose].toLowerCase()} questions
              </p>
              <div className="flex flex-wrap gap-2">
                <Button to={`/admin/questions?offering=${done.offeringId}&chapter=${done.chapterId}&purpose=${done.purpose}`}>
                  View in question bank
                </Button>
                {done.purpose === "exam" && <Button variant="secondary" to="/admin/examinations">Go to examinations</Button>}
                <Button variant="secondary" onClick={() => setDone(null)}>Import another file</Button>
              </div>
            </>
          ) : (
            <p className="text-sm text-bad">
              Import rejected: {done.result.errors[0]?.message ?? "an error occurred"}
              {done.result.errors[0] ? ` (row ${done.result.errors[0].row})` : ""}. Nothing was saved.
            </p>
          )}
        </Card>
      )}

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">1. What are these questions for?</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {(["practice", "exam"] as Purpose[]).map((p) => (
            <button
              key={p}
              aria-pressed={purpose === p}
              onClick={() => { setPurpose(p); reset(); }}
              className={`rounded-xl border p-3 text-left ${purpose === p ? "border-ink bg-ink-tint" : "border-line bg-white"}`}
            >
              <p className="font-display font-bold">{purposeLabels[p]} questions</p>
              <p className="text-sm text-muted">{purposeHelp[p]}</p>
            </button>
          ))}
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">2. Where do they go?</h2>
        <label className="block text-sm font-semibold">
          Subject
          <select className={inputClass} value={offeringId} onChange={(e) => { setOfferingId(e.target.value); reset(); }}>
            <option value="">Select a subject</option>
            {groups.map(([title, items]) => (
              <optgroup key={title} label={title}>
                {items.map((o) => <option key={o.id} value={o.id}>{o.subjectName}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold">
          Chapter
          <select className={inputClass} value={chapterId} disabled={!offeringId} onChange={(e) => { setChapterId(e.target.value); reset(); }}>
            <option value="">Select a chapter</option>
            {chapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-semibold">
            Question type
            <select className={inputClass} value={type} onChange={(e) => { setType(e.target.value as ImportKind); reset(); }}>
              {(Object.keys(kindLabels) as ImportKind[]).map((t) => <option key={t} value={t}>{kindLabels[t]}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Import as
            <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value as "published" | "draft")}>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </label>
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">3. Get the template</h2>
        <p className="text-sm text-muted">{formatHelp[type]}</p>
        <Button variant="secondary" onClick={downloadTemplate}>Download {kindLabels[type]} template</Button>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">4. Upload and check</h2>
        <input type="file" accept=".csv,text/csv" disabled={!ready || busy} onChange={onFile} className="block w-full text-sm" />
        {!ready && <p className="text-sm text-muted">Choose a subject and chapter first.</p>}
        {busy && <p className="text-sm text-muted">Working...</p>}

        {checked && (
          <div className="space-y-3">
            <p className="font-semibold">
              {filename}: {totalRows} row{totalRows === 1 ? "" : "s"}, {totalRows - errors.length} valid, {errors.length} with errors
            </p>
            {errors.length > 0 ? (
              <>
                <p className="text-sm text-bad">Nothing was imported. Fix these rows in your file and upload it again.</p>
                <ul className="max-h-72 space-y-1 overflow-y-auto rounded-lg border border-line p-3 text-sm">
                  {errors.slice(0, 100).map((er, i) => (
                    <li key={i}><span className="font-semibold">Row {er.row}:</span> {er.message}</li>
                  ))}
                  {errors.length > 100 && <li className="text-muted">...and {errors.length - 100} more</li>}
                </ul>
              </>
            ) : (
              <>
                <p className="text-sm text-ok">All rows are valid. First questions in the file:</p>
                <ol className="list-decimal space-y-1 pl-5 text-sm">
                  {preview.map((s, i) => <li key={i} className="line-clamp-2">{s}</li>)}
                </ol>
              </>
            )}
            <div className="flex flex-wrap gap-2">
              <Button disabled={busy || errors.length > 0} onClick={confirmImport}>
                Import {rows.length} {purposeLabels[purpose].toLowerCase()} question{rows.length === 1 ? "" : "s"}
              </Button>
              <Button variant="secondary" disabled={busy} onClick={reset}>Cancel</Button>
            </div>
          </div>
        )}
      </Card>

      <section className="space-y-4">
        <h2 className="text-lg font-bold">Import history</h2>
        {history.length === 0 && <p className="text-sm text-muted">No imports yet.</p>}

        {historyGroups.map((g) => (
          <div key={g.grade} className="space-y-3 rounded-2xl border border-line bg-white p-4">
            <p className="font-display text-xl font-bold">
              Grade {g.grade} <span className="text-sm font-normal text-muted">({g.total} imports)</span>
            </p>

            {g.subjects.map((s) => (
              <div key={s.key} className="space-y-2 border-t border-line pt-3">
                <p className="font-semibold">
                  {s.subject}
                  {s.stream ? <span className="font-normal text-muted"> · {s.stream}</span> : null}
                  <span className="font-normal text-muted"> ({s.items.length})</span>
                </p>

                {s.items.map((h) => (
                  <Card key={h.id} className="space-y-2">
                    <button className="w-full text-left" onClick={() => toggleHistory(h.id)}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{h.filename}</p>
                          <p className="text-sm text-muted">
                            {one(h.chapters)?.title ?? "Chapter"} · {new Date(h.created_at).toLocaleString()}
                          </p>
                        </div>
                        <Badge tone={h.status === "completed" ? "success" : "danger"}>{h.status}</Badge>
                      </div>
                      <p className="mt-1 text-sm">{h.valid_rows} valid · {h.rejected_rows} rejected · {h.total_rows} total</p>
                    </button>

                    {openId === h.id && (
                      openErrors.length === 0 ? (
                        <p className="text-sm text-muted">No row errors recorded.</p>
                      ) : (
                        <ul className="max-h-60 space-y-1 overflow-y-auto rounded-lg border border-line p-3 text-sm">
                          {openErrors.slice(0, 100).map((er, i) => (
                            <li key={i}><span className="font-semibold">Row {er.row}:</span> {er.message}</li>
                          ))}
                        </ul>
                      )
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
