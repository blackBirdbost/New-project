import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import { useAuth } from "@/modules/authentication/AuthContext";
import { closeExpiredAttempts, examSubjectLabel, examTypeLabels, listExams, type ExamRow } from "@/modules/examinations/examService";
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

export default function ExaminationsPage() {
  const { roles } = useAuth();
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [tab, setTab] = useState<Tab>("published");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    listExams().then(setExams).catch((e) => setError(msg(e))).finally(() => setLoading(false));
  }, []);

  const visible = exams.filter((e) => tab === "all" || e.status === tab);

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
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold min-h-[44px] ${tab === t.key ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner label="Loading examinations" />
      ) : visible.length === 0 ? (
        <EmptyState title="No examinations here" description="Create an examination to get started." />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {visible.map((e) => (
            <Link key={e.id} to={`/admin/examinations/${e.id}`} className="block">
              <Card className="space-y-2 hover:border-ink">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-display text-lg font-bold">{e.title}</p>
                  <Badge tone={tone[e.status]}>{e.status}</Badge>
                </div>
                <p className="text-sm text-muted">{examSubjectLabel(e)}</p>
                <p className="text-sm">{examTypeLabels[e.exam_type]} · {e.duration_minutes} min · {e.total_marks} marks</p>
                <p className="text-sm text-muted">{when(e.starts_at)} to {when(e.ends_at)}</p>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {roles.includes("super_admin") && (
        <Card className="space-y-2">
          <h2 className="text-lg font-bold">Housekeeping</h2>
          <p className="text-sm text-muted">Attempts whose time ran out are graded automatically when the student returns. This button closes and grades all of them now.</p>
          <Button variant="secondary" onClick={closeExpired}>Close expired attempts</Button>
        </Card>
      )}
    </div>
  );
}
