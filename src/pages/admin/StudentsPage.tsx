import { useCallback, useEffect, useMemo, useState } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import { listStudents, setStudentStatus, type StudentRow } from "@/modules/students/studentService";
import type { AccountStatus } from "@/types/auth";

type Filter = AccountStatus | "all";

const tabs: { key: Filter; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "suspended", label: "Suspended" },
  { key: "all", label: "All" },
];

const tone: Record<AccountStatus, "warning" | "success" | "danger"> = {
  pending: "warning",
  approved: "success",
  rejected: "danger",
  suspended: "danger",
};

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("pending");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStudents(await listStudents());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load students.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: students.length, pending: 0, approved: 0, rejected: 0, suspended: 0 };
    students.forEach((s) => { c[s.status] += 1; });
    return c;
  }, [students]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      if (filter !== "all" && s.status !== filter) return false;
      if (!q) return true;
      return [s.full_name, s.email, s.student_id ?? ""].some((v) => v.toLowerCase().includes(q));
    });
  }, [students, filter, query]);

  const act = async (s: StudentRow, status: AccountStatus, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusyId(s.id);
    setError(null);
    try {
      await setStudentStatus(s.id, status);
      setStudents((prev) => prev.map((x) => (x.id === s.id ? { ...x, status } : x)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Students</h1>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setFilter(t.key)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold min-h-[44px] ${filter === t.key ? "border-ink bg-ink text-white" : "border-line bg-white text-text"}`}
          >
            {t.label} ({counts[t.key]})
          </button>
        ))}
      </div>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search by name, email or student ID"
        className="w-full rounded-lg border border-line bg-white px-3 py-2.5"
      />

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}

      {loading ? (
        <Spinner label="Loading students" />
      ) : visible.length === 0 ? (
        <EmptyState title="No students here" description="No students match this filter or search." />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {visible.map((s) => (
            <Card key={s.id} className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-bold">{s.full_name}</p>
                  <p className="truncate text-sm text-muted">{s.email}</p>
                </div>
                <Badge tone={tone[s.status]}>{s.status}</Badge>
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                <dt className="text-muted">Grade</dt>
                <dd>{s.grade ? `Grade ${s.grade}` : "—"}{s.stream ? ` · ${s.stream}` : ""}</dd>
                <dt className="text-muted">Student ID</dt>
                <dd>{s.student_id ?? "—"}</dd>
                <dt className="text-muted">School</dt>
                <dd>{s.school_name ?? "—"}</dd>
                <dt className="text-muted">Phone</dt>
                <dd>{s.phone ?? "—"}</dd>
                <dt className="text-muted">Registered</dt>
                <dd>{new Date(s.created_at).toLocaleDateString()}</dd>
              </dl>

              <div className="flex flex-wrap gap-2">
                {(s.status === "pending" || s.status === "rejected" || s.status === "suspended") && (
                  <Button disabled={busyId === s.id} onClick={() => act(s, "approved")}>
                    {s.status === "suspended" ? "Reactivate" : "Approve"}
                  </Button>
                )}
                {s.status === "pending" && (
                  <Button variant="secondary" disabled={busyId === s.id} onClick={() => act(s, "rejected", `Reject ${s.full_name}?`)}>
                    Reject
                  </Button>
                )}
                {s.status === "approved" && (
                  <Button variant="secondary" disabled={busyId === s.id} onClick={() => act(s, "suspended", `Suspend ${s.full_name}? They will lose access immediately.`)}>
                    Suspend
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
                  }
