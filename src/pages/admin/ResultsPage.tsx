import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import { listExams, type ExamRow } from "@/modules/examinations/examService";
import { downloadResultsCsv, listResults, resultLabel, type ResultRow } from "@/modules/results/resultsService";

type Status = "all" | "passed" | "failed" | "pending";
const statuses: { key: Status; label: string }[] = [
  { key: "all", label: "All" },
  { key: "passed", label: "Passed" },
  { key: "failed", label: "Failed" },
  { key: "pending", label: "Pending grading" },
];
const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
const unique = (list: (string | number | null)[]) =>
  [...new Set(list.filter((v): v is string | number => v !== null))].sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }));

export default function ResultsPage() {
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [rows, setRows] = useState<ResultRow[]>([]);
  const [examId, setExamId] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<Status>("all");
  const [grade, setGrade] = useState("");
  const [stream, setStream] = useState("");
  const [subject, setSubject] = useState("");
  const [year, setYear] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listExams().then(setExams).catch((e) => setError(msg(e)));
  }, []);

  useEffect(() => {
    setLoading(true);
    listResults(examId || null).then(setRows).catch((e) => setError(msg(e))).finally(() => setLoading(false));
  }, [examId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (q && !r.student_name.toLowerCase().includes(q) && !(r.student_code ?? "").toLowerCase().includes(q)) return false;
      if (grade && String(r.grade) !== grade) return false;
      if (stream && (r.stream ?? "Common") !== stream) return false;
      if (subject && r.subject !== subject) return false;
      if (year && r.academic_year !== year) return false;
      if (status === "pending") return r.grading_status === "pending";
      if (status === "passed") return r.grading_status === "complete" && r.passed === true;
      if (status === "failed") return r.grading_status === "complete" && r.passed === false;
      return true;
    });
  }, [rows, search, grade, stream, subject, year, status]);

  const complete = filtered.filter((r) => r.grading_status === "complete");
  const average = complete.length ? Math.round(complete.reduce((t, r) => t + Number(r.percentage), 0) / complete.length) : null;
  const passRate = complete.length ? Math.round((complete.filter((r) => r.passed).length / complete.length) * 100) : null;
  const pendingCount = rows.filter((r) => r.grading_status === "pending").length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Results</h1>
        <Button variant="secondary" disabled={filtered.length === 0} onClick={() => downloadResultsCsv(filtered)}>Export CSV</Button>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}

      {pendingCount > 0 && (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-marker bg-marker/30">
          <p className="font-semibold">{pendingCount} result{pendingCount === 1 ? "" : "s"} waiting for written-answer grading</p>
          <Button to="/admin/grading">Open grading queue</Button>
        </Card>
      )}

      <Card className="space-y-3">
        <input type="search" className={inputClass} placeholder="Search by student name or ID" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <label className="col-span-2 block text-sm font-semibold lg:col-span-3">Examination
            <select className={inputClass} value={examId} onChange={(e) => setExamId(e.target.value)}>
              <option value="">All examinations</option>
              {exams.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">Grade
            <select className={inputClass} value={grade} onChange={(e) => setGrade(e.target.value)}>
              <option value="">All</option>
              {unique(rows.map((r) => r.grade)).map((g) => <option key={g} value={g}>Grade {g}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">Stream
            <select className={inputClass} value={stream} onChange={(e) => setStream(e.target.value)}>
              <option value="">All</option>
              {unique(rows.map((r) => r.stream ?? "Common")).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">Subject
            <select className={inputClass} value={subject} onChange={(e) => setSubject(e.target.value)}>
              <option value="">All</option>
              {unique(rows.map((r) => r.subject)).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">Academic year
            <select className={inputClass} value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="">All</option>
              {unique(rows.map((r) => r.academic_year)).map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
        </div>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1">
          {statuses.map((s) => (
            <button key={s.key} onClick={() => setStatus(s.key)}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold min-h-[44px] ${status === s.key ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>
              {s.label}
            </button>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-3 gap-3">
        <Card><p className="text-sm text-muted">Results</p><p className="font-display text-3xl font-bold">{filtered.length}</p></Card>
        <Card><p className="text-sm text-muted">Average</p><p className="font-display text-3xl font-bold">{average === null ? "—" : `${average}%`}</p></Card>
        <Card><p className="text-sm text-muted">Pass rate</p><p className="font-display text-3xl font-bold">{passRate === null ? "—" : `${passRate}%`}</p></Card>
      </div>

      {loading ? (
        <Spinner label="Loading results" />
      ) : filtered.length === 0 ? (
        <EmptyState title="No results" description="No results match these filters yet." />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {filtered.map((r) => (
            <Card key={r.attempt_id} className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-display text-lg font-bold">{r.student_name}</p>
                  <p className="text-sm text-muted">{r.student_code ?? "No student ID"} · Grade {r.grade} · {r.stream ?? "Common"}</p>
                </div>
                <Badge tone={r.grading_status === "pending" ? "warning" : r.passed ? "success" : "danger"}>{resultLabel(r)}</Badge>
              </div>
              <p className="text-sm">{r.exam_title} · {r.subject} · attempt {r.attempt_number}</p>
              <p className="text-sm">
                {r.grading_status === "complete"
                  ? <><span className="font-semibold">{Math.round(r.percentage)}%</span> ({r.marks_obtained} / {r.total_marks} marks)</>
                  : <span className="text-muted">Score will be final after grading</span>}
                <span className="text-muted"> · {Math.round(r.time_spent_seconds / 60)} min · {new Date(r.submitted_at).toLocaleDateString()}</span>
              </p>
              {r.grading_status === "pending" && (
                <Link to={`/admin/grading?attempt=${r.attempt_id}`} className="inline-flex min-h-[44px] items-center font-semibold text-ink">Grade written answers</Link>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
