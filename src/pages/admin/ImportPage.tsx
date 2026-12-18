import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { inputClass } from "@/components/ui/Field";
import { listChapters, listOfferings, type Chapter, type Offering } from "@/modules/academics/academicsService";
import { buildImportRows, formatHelp, templateCsv, type ImportError } from "@/modules/questions/csv";
import { listImportErrors, listImports, runImport, type ImportRecord, type ImportResult } from "@/modules/questions/importService";
import { typeLabels, type QuestionType } from "@/modules/questions/questionService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? v[0] ?? null : v);

export default function ImportPage() {
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [offeringId, setOfferingId] = useState("");
  const [chapterId, setChapterId] = useState("");
  const [type, setType] = useState<QuestionType>("mcq");
  const [status, setStatus] = useState<"published" | "draft">("published");

  const [filename, setFilename] = useState("");
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [errors, setErrors] = useState<ImportError[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<ImportResult | null>(null);

  const [history, setHistory] = useState<ImportRecord[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [openErrors, setOpenErrors] = useState<ImportError[]>([]);

  const loadHistory = () => listImports().then(setHistory).catch((e) => setError(msg(e)));

  useEffect(() => {
    listOfferings().then(setOfferings).catch((e) => setError(msg(e)));
    loadHistory();
  }, []);

  useEffect(() => {
    setChapterId("");
    if (!offeringId) {
      setChapters([]);
      return;
    }
    listChapters(offeringId).then((c) => setChapters(c.filter((x) => !x.archived_at))).catch((e) => setError(msg(e)));
  }, [offeringId]);

  const groups = useMemo(() => {
    const map = new Map<string, Offering[]>();
    offerings.forEach((o) => {
      const key = `Grade ${o.grade} · ${o.stream ?? "Common"}`;
      map.set(key, [...(map.get(key) ?? []), o]);
    });
    return [...map.entries()];
  }, [offerings]);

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
      const built = buildImportRows(type, await file.text());
      if (built.fatal) {
        setError(built.fatal);
        return;
      }
      setFilename(file.name);
      setRows(built.rows);
      setTotalRows(built.rows.length + built.errors.length);
      let all = [...built.errors];
      if (built.rows.length > 0) {
        const res = await runImport(chapterId, file.name, status, built.rows, true);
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
      const res = await runImport(chapterId, filename, status, rows, false);
      setDone(res);
      reset();
      loadHistory();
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

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">CSV import</h1>
        <p className="text-muted">Upload many questions at once. The whole file is imported only if every row is valid.</p>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">1. Choose where the questions go</h2>
        <label className="block text-sm font-semibold">Subject
          <select className={inputClass} value={offeringId} onChange={(e) => { setOfferingId(e.target.value); reset(); }}>
            <option value="">Select a subject</option>
            {groups.map(([title, items]) => (
              <optgroup key={title} label={title}>
                {items.map((o) => <option key={o.id} value={o.id}>{o.subjectName}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold">Chapter
          <select className={inputClass} value={chapterId} disabled={!offeringId} onChange={(e) => { setChapterId(e.target.value); reset(); }}>
            <option value="">Select a chapter</option>
            {chapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-semibold">Question type
            <select className={inputClass} value={type} onChange={(e) => { setType(e.target.value as QuestionType); reset(); }}>
              {(Object.keys(typeLabels) as QuestionType[]).map((t) => <option key={t} value={t}>{typeLabels[t]}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">Import as
            <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value as "published" | "draft")}>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </label>
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">2. Get the template</h2>
        <p className="text-sm text-muted">{formatHelp[type]}</p>
        <Button variant="secondary" onClick={downloadTemplate}>Download {typeLabels[type]} template</Button>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">3. Upload and check</h2>
        <input type="file" accept=".csv,text/csv" disabled={!ready || busy} onChange={onFile} className="block w-full text-sm" />
        {!ready && <p className="text-sm text-muted">Choose a chapter first.</p>}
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
              <p className="text-sm text-ok">All rows are valid.</p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button disabled={busy || errors.length > 0} onClick={confirmImport}>Import {rows.length} question{rows.length === 1 ? "" : "s"}</Button>
              <Button variant="secondary" disabled={busy} onClick={reset}>Cancel</Button>
            </div>
          </div>
        )}

        {done && (
          <div role="status" className={`rounded-lg px-3 py-2 text-sm ${done.status === "completed" ? "bg-green-50 text-ok" : "bg-red-50 text-bad"}`}>
            {done.status === "completed"
              ? `Imported ${done.total} questions.`
              : `Import rejected: ${done.errors[0]?.message ?? "an error occurred"}${done.errors[0] ? ` (row ${done.errors[0].row})` : ""}. Nothing was saved.`}
          </div>
        )}
      </Card>

      <section className="space-y-2">
        <h2 className="text-lg font-bold">Import history</h2>
        {history.length === 0 && <p className="text-sm text-muted">No imports yet.</p>}
        {history.map((h) => (
          <Card key={h.id} className="space-y-2">
            <button className="w-full text-left" onClick={() => toggleHistory(h.id)}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{h.filename}</p>
                  <p className="text-sm text-muted">{one(h.chapters)?.title ?? "Chapter"} · {new Date(h.created_at).toLocaleString()}</p>
                </div>
                <Badge tone={h.status === "completed" ? "success" : "danger"}>{h.status}</Badge>
              </div>
              <p className="mt-1 text-sm">{h.valid_rows} valid · {h.rejected_rows} rejected · {h.total_rows} total</p>
            </button>
            {openId === h.id && (
              openErrors.length === 0 ? <p className="text-sm text-muted">No row errors recorded.</p> : (
                <ul className="max-h-60 space-y-1 overflow-y-auto rounded-lg border border-line p-3 text-sm">
                  {openErrors.slice(0, 100).map((er, i) => <li key={i}><span className="font-semibold">Row {er.row}:</span> {er.message}</li>)}
                </ul>
              )
            )}
          </Card>
        ))}
      </section>
    </div>
  );
    }
