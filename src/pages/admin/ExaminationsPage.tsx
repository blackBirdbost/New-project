import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import GiveExam from "@/features/reports/GiveExam";
import { useAuth } from "@/modules/authentication/AuthContext";
import { groupByGradeSubject } from "@/modules/academics/groupByGradeSubject";
import {
  closeExpiredAttempts, countAttempts, deleteExam, examSubjectLabel, examTypeLabels, listExams, setExamStatus, type ExamRow,
} from "@/modules/examinations/examService";
import type { QStatus } from "@/modules/questions/questionService";

type Tab = QStatus | "all";
const tabs: { key: Tab; label: string }[] = [
  { key: "draft", label: "Draft" },
  { key: "published", label: "Published" },
  { key: "archived", label: "Archived" },
  { key: "all", label: "All" },
];
const tone = { draft: "warning", published: "success", archived: "danger" } as const;
const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
const when = (iso: string) => new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

function parseLabel(label: string): { subject: string; grade: number; stream: string | null } {
  const parts = label.split(" · ").map((p) => p.trim());
  const subject = parts[0] ?? "Unknown subject";
  const gradePart = parts.find((p) => /^Grade\s+\d+/i.test(p));
  const grade = gradePart ? Number(gradePart.match(/\d+/)?.[0] ?? 0) : 0;
  const streamPart = parts.find((p) => p !== subject && p !== gradePart && !/^Grade\s+\d+/i.test(p));
  return { subject, grade, stream: streamPart ?? null };
}

export default function ExaminationsPage() {
  const { roles } = useAuth();
  const isSuper = roles.includes("super_admin");
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [tab, setTab] = useState<Tab>("published");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    listExams().then(setExams).catch((e) => setError(msg(e))).finally(() => setLoading(false));
  }, []);

  const visible = exams.filter((e) => tab === "all" || e.status === tab);

  const groups = useMemo(
    () => groupByGradeSubject(visible, (e) => parseLabel(examSubjectLabel(e))),
    [visible]
  );

  const setMany = async (list: ExamRow[], next: QStatus) => {
    const targets = list.filter((e) => e.status !== next && e.status !== "archived");
    if (targets.length === 0) {
      setNotice(next === "published" ? "Everything here is already visible." : "Everything here is already hidden.");
      return;
    }
    const verb = next === "published" ? "Show" : "Hide";
    if (!window.confirm(`${verb} ${targets.length} exam${targets.length === 1 ? "" : "s"} for students?`)) return;

    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      for (const e of targets) {
        await setExamStatus(e.id, next);
      }
      setExams((prev) => prev.map((x) => (targets.some((t) => t.id === x.id) ? { ...x, status: next } : x)));
      setNotice(`${targets.length} exam${targets.length === 1 ? "" : "s"} ${next === "published" ? "shown" : "hidden"}.`);
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (exam: ExamRow) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const n = await countAttempts(exam.id);
      if (!window.confirm(`Delete "${exam.title}" forever? ${n} student attempt(s), their results and certificates will be removed. This cannot be undone.`)) return;
      await deleteExam(exam.id);
      setExams((prev) => prev.filter((x) => x.id !== exam.id));
      setNotice(`"${exam.title}" was deleted.`);
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const closeExpired = async () => {
    setError(null);
    setNotice(null);
    try {
      const n = await closeExpiredAttempts();
      setNotice(n === 0 ? "No expired attempts to close." : `Closed and graded ${n} expired attempt${n === 1 ? "" : "s"}.`);
    } catch (e) {
      setError(msg(e));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Examinations</h1>
        <Button to="/admin/examinations/new">New examination</Button>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-ok">{notice}</p>}

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold min-h-[44px] ${
              tab === t.key ? "border-ink bg-ink text-white" : "border-line bg-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner label="Loading examinations" />
      ) : visible.length === 0 ? (
        <EmptyState title="No examinations here" description="Create an examination to get started." />
      ) : (
        groups.map((g) => (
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

                {s.items.map((e) => (
                  <div key={e.id} className="space-y-1">
                    <Link to={`/admin/examinations/${e.id}`} className="block">
                      <Card className="space-y-2 hover:border-ink">
                        <div className="flex items-start justify-between gap-3">
                          <p className="font-display text-base font-bold">{e.title}</p>
                          <Badge tone={tone[e.status]}>{e.status}</Badge>
                        </div>
                        <p className="text-sm">
                          {examTypeLabels[e.exam_type]} · {e.duration_minutes} min · {e.total_marks} marks
                        </p>
                        <p className="text-sm text-muted">{when(e.starts_at)} to {when(e.ends_at)}</p>
                      </Card>
                    </Link>
                    <GiveExam examId={e.id} />
                    {isSuper && (
                      <Button variant="ghost" className="text-bad" disabled={busy} onClick={() => remove(e)}>
                        Delete permanently
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        ))
      )}

      {isSuper && (
        <Card className="space-y-2">
          <h2 className="text-lg font-bold">Housekeeping</h2>
          <p className="text-sm text-muted">
            Attempts whose time ran out are graded automatically when the student returns. This button closes and grades all of them now.
          </p>
          <Button variant="secondary" onClick={closeExpired}>Close expired attempts</Button>
        </Card>
      )}
    </div>
  );
}
