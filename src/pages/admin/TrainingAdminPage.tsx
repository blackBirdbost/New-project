import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import { listChapters, listOfferings, type Chapter, type Offering } from "@/modules/academics/academicsService";
import { buildImportRows, formatHelp, templateCsv, type ImportError } from "@/modules/questions/csv";
import { runImport } from "@/modules/questions/importService";
import { typeLabels, type QuestionType } from "@/modules/questions/questionService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

interface Saved {
  count: number;
  offeringId: string;
  chapterId: string;
}

export default function TrainingAdminPage() {
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);

  const [grade, setGrade] = useState("");
  const [offeringId, setOfferingId] = useState("");
  const [chapterId, setChapterId] = useState("");
  const [type, setType] = useState<QuestionType>("mcq");
  const [status, setStatus] = useState<"published" | "draft">("published");

  const [filename, setFilename] = useState("");
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [errors, setErrors] = useState<ImportError[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [checked, setChecked] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saved, setSaved] = useState<Saved | null>(null);

  useEffect(() => {
    listOfferings()
      .then(setOfferings)
      .catch((e) => setError(msg(e)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!offeringId) {
      setChapters([]);
      setChapterId("");
      return;
    }
    let active = true;
    listChapters(offeringId)
      .then((list) => {
        if (!active) return;
        setChapters(list.filter((c) => !c.archived_at));
        setChapterId("");
      })
      .catch((e) => {
        if (active) setError(msg(e));
      });
    return () => {
      active = false;
    };
  }, [offeringId]);

  const grades = useMemo(
    () => [...new Set(offerings.map((o) => o.grade))].sort((a, b) => a - b),
    [offerings]
  );

  const subjects = useMemo(
    () =>
      offerings
        .filter((o) => String(o.grade) === grade)
        .sort(
          (a, b) =>
            a.subjectName.localeCompare(b.subjectName) ||
            (a.stream ?? "").localeCompare(b.stream ?? "")
        ),
    [offerings, grade]
  );

  const selectedOffering = offerings.find((o) => o.id === offeringId) ?? null;
  const selectedChapter = chapters.find((c) => c.id === chapterId) ?? null;
  const ready = !!chapterId;

  const resetFile = () => {
    setFilename("");
    setRows([]);
    setErrors([]);
    setTotalRows(0);
    setChecked(false);
    setFileKey((k) => k + 1);
  };

  const downloadTemplate = () => {
    const blob = new Blob([templateCsv(type)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `training_template_${type}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    resetFile();
    setNotice(null);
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

      // Every question from this page is practice, never exam.
      const practiceRows = built.rows.map((r) => ({ ...r, purpose: "practice" }));
      setFilename(file.name);
      setRows(practiceRows);
      setTotalRows(practiceRows.length + built.errors.length);

      let all = [...built.errors];
      if (practiceRows.length > 0) {
        const res = await runImport(chapterId, file.name, status, practiceRows, true);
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
    setNotice(null);
    try {
      const result = await runImport(chapterId, filename, status, rows, false);
      if (result.status === "completed") {
        setSaved({ count: result.total, offeringId, chapterId });
        setNotice(
          `${result.total} practice question${result.total === 1 ? "" : "s"} added to ${selectedChapter?.title ?? "the chapter"}. ${
            status === "published" ? "Students can practice them now." : "They are saved as drafts."
          }`
        );
        resetFile();
      } else {
        const first = result.errors[0];
        setError(`Import rejected${first ? `: row ${first.row}, ${first.message}` : ""}. Nothing was saved.`);
      }
    } catch (err) {
      setError(msg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Training questions</h1>
        <p className="text-muted">
          Add practice questions to a chapter. Students get them in the Training center. For exam papers, use Exam parts.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">
          {error}
        </p>
      )}

      {notice && (
        <div role="status" className="space-y-3 rounded-lg bg-green-50 px-3 py-3 text-sm text-ok">
          <p>{notice}</p>
          {saved && (
            <Button
              variant="secondary"
              to={`/admin/questions?offering=${saved.offeringId}&chapter=${saved.chapterId}&purpose=practice`}
            >
              View in question bank
            </Button>
          )}
        </div>
      )}

      {loading && <Spinner label="Loading subjects" />}

      <Card className="space-y-4">
        <h2 className="text-lg font-bold">1. Choose the chapter</h2>

        <label className="block text-sm font-semibold">
          Grade
          <select
            className={inputClass}
            value={grade}
            onChange={(e) => {
              setGrade(e.target.value);
              setOfferingId("");
              resetFile();
            }}
          >
            <option value="">Select a grade</option>
            {grades.map((g) => (
              <option key={g} value={g}>
                Grade {g}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-semibold">
          Subject
          <select
            className={inputClass}
            value={offeringId}
            disabled={!grade}
            onChange={(e) => {
              setOfferingId(e.target.value);
              resetFile();
            }}
          >
            <option value="">Select a subject</option>
            {subjects.map((o) => (
              <option key={o.id} value={o.id}>
                {o.subjectName}
                {o.stream ? ` · ${o.stream}` : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-semibold">
          Chapter
          <select
            className={inputClass}
            value={chapterId}
            disabled={!offeringId}
            onChange={(e) => {
              setChapterId(e.target.value);
              resetFile();
            }}
          >
            <option value="">Select a chapter</option>
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>

        {selectedOffering && selectedChapter && (
          <p className="rounded-lg bg-ink-tint px-3 py-2 text-sm">
            Questions will go to: <span className="font-semibold">Grade {selectedOffering.grade}
            {selectedOffering.stream ? ` · ${selectedOffering.stream}` : ""} · {selectedOffering.subjectName} · {selectedChapter.title}</span>
          </p>
        )}
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-bold">2. Upload questions</h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Question type
            <select
              className={inputClass}
              value={type}
              onChange={(e) => {
                setType(e.target.value as QuestionType);
                resetFile();
              }}
            >
              {(Object.keys(typeLabels) as QuestionType[]).map((t) => (
                <option key={t} value={t}>
                  {typeLabels[t]}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-semibold">
            Show to students
            <select
              className={inputClass}
              value={status}
              onChange={(e) => setStatus(e.target.value as "published" | "draft")}
            >
              <option value="published">Yes, publish now</option>
              <option value="draft">No, keep as a draft</option>
            </select>
          </label>
        </div>

        <div className="space-y-2 rounded-lg border border-line p-3">
          <p className="text-sm text-muted">{formatHelp[type]}</p>
          <Button variant="secondary" onClick={downloadTemplate}>
            Download {typeLabels[type]} template
          </Button>
        </div>

        <div className="space-y-2">
          <input
            key={fileKey}
            type="file"
            accept=".csv,text/csv"
            disabled={!ready || busy}
            onChange={onFile}
            className="block w-full text-sm"
          />
          {!ready && <p className="text-sm text-muted">Choose a grade, subject and chapter first.</p>}
          {busy && <p className="text-sm text-muted">Working...</p>}
        </div>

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
                    <li key={i}>
                      <span className="font-semibold">Row {er.row}:</span> {er.message}
                    </li>
                  ))}
                  {errors.length > 100 && <li className="text-muted">...and {errors.length - 100} more</li>}
                </ul>
              </>
            ) : (
              <p className="text-sm text-ok">All rows are valid and ready to import.</p>
            )}

            <div className="flex flex-wrap gap-2">
              <Button disabled={busy || errors.length > 0} onClick={confirmImport}>
                Import {rows.length} practice question{rows.length === 1 ? "" : "s"}
              </Button>
              <Button variant="secondary" disabled={busy} onClick={resetFile}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        <p className="text-xs text-muted">{purposeNote}</p>
      </Card>
    </div>
  );
}

const purposeNote = "These questions are for Training only. They will not appear in examinations.";
