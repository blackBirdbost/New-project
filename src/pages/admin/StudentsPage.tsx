import { useCallback, useEffect, useMemo, useState } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import { listGradesAndStreams, type GradesAndStreams } from "@/modules/grades/gradeService";
import {
  listStudentTable, setStudentPlacement, setStudentStatus, type StudentTableRow,
} from "@/modules/students/studentAdminService";
import type { AccountStatus } from "@/types/auth";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

type StatusFilter = AccountStatus | "all";

const statusTabs: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "suspended", label: "Suspended" },
  { key: "rejected", label: "Rejected" },
];

const tone: Record<AccountStatus, "warning" | "success" | "danger"> = {
  pending: "warning",
  approved: "success",
  rejected: "danger",
  suspended: "danger",
};

interface Editing {
  student: StudentTableRow;
  gradeId: string;
  streamId: string;
}

export default function StudentsPage() {
  const [rows, setRows] = useState<StudentTableRow[]>([]);
  const [places, setPlaces] = useState<GradesAndStreams | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [gradeFilter, setGradeFilter] = useState<number | "none" | "all">("all");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Editing | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [students, grades] = await Promise.all([listStudentTable(), listGradesAndStreams()]);
      setRows(students);
      setPlaces(grades);
    } catch (e) {
      setError(msg(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const countOf = (k: StatusFilter) => (k === "all" ? rows.length : rows.filter((r) => r.status === k).length);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((s) => {
      if (status !== "all" && s.status !== status) return false;
      if (gradeFilter === "none" && s.grade !== null) return false;
      if (typeof gradeFilter === "number" && s.grade !== gradeFilter) return false;
      if (!q) return true;
      return [s.full_name, s.email, s.student_id ?? "", s.phone ?? ""].some((v) => v.toLowerCase().includes(q));
    });
  }, [rows, status, gradeFilter, query]);

  // One section per grade (9, 10, 11, 12), then "Not placed". Names sorted A to Z.
  const groups = useMemo(() => {
    const map = new Map<number, StudentTableRow[]>();
    visible.forEach((s) => {
      const key = s.grade ?? 0;
      map.set(key, [...(map.get(key) ?? []), s]);
    });
    return [...map.entries()]
      .sort(([a], [b]) => (a || 99) - (b || 99))
      .map(([grade, list]) => ({
        grade,
        list: [...list].sort((x, y) => x.full_name.localeCompare(y.full_name)),
      }));
  }, [visible]);

  const changeStatus = async (s: StudentTableRow, next: AccountStatus, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusyId(s.id);
    setError(null);
    setNotice(null);
    try {
      await setStudentStatus(s.id, next);
      setRows((prev) => prev.map((x) => (x.id === s.id ? { ...x, status: next } : x)));
      setNotice(`${s.full_name}: ${next}.`);
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusyId(null);
    }
  };

  const startEdit = (s: StudentTableRow) => {
    setEditing({ student: s, gradeId: s.grade_id ?? "", streamId: s.stream_id ?? "" });
    setError(null);
    setNotice(null);
  };

  const selectedGrade = places?.grades.find((g) => g.id === editing?.gradeId);
  const needsStream = !!selectedGrade?.requires_stream;

  const savePlacement = async () => {
    if (!editing) return;
    if (!editing.gradeId) {
      setError("Choose a grade.");
      return;
    }
    if (needsStream && !editing.streamId) {
      setError("This grade needs a stream: Social Science or Natural Science.");
      return;
    }
    setBusyId(editing.student.id);
    setError(null);
    try {
      await setStudentPlacement(editing.student.id, editing.gradeId, needsStream ? editing.streamId : null);
      setNotice(`${editing.student.full_name} is placed in ${selectedGrade?.name ?? "the grade"}.`);
      setEditing(null);
      await load();
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusyId(null);
    }
  };

  const statusButtons = (s: StudentTableRow) => {
    const busy = busyId === s.id;
    return (
      <div className="flex flex-wrap gap-1">
        {(s.status === "pending" || s.status === "rejected") && (
          <Button disabled={busy} onClick={() => changeStatus(s, "approved")}>Approve</Button>
        )}
        {s.status === "pending" && (
          <Button variant="secondary" disabled={busy} onClick={() => changeStatus(s, "rejected", `Reject ${s.full_name}?`)}>
            Reject
          </Button>
        )}
        {s.status === "approved" && (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => changeStatus(s, "suspended", `Suspend ${s.full_name}? They will lose access immediately.`)}
          >
            Suspend
          </Button>
        )}
        {s.status === "suspended" && (
          <Button disabled={busy} onClick={() => changeStatus(s, "approved")}>Reactivate</Button>
        )}
        <Button variant="ghost" disabled={busy} onClick={() => startEdit(s)}>Edit grade</Button>
      </div>
    );
  };

  if (loading) return <Spinner label="Loading students" />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Students</h1>
        <p className="text-muted">Students are grouped by grade and listed A to Z. Use the buttons to approve, suspend or move a student.</p>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-ok">{notice}</p>}

      {editing && places && (
        <Card className="space-y-3">
          <p className="font-display text-lg font-bold">Edit grade: {editing.student.full_name}</p>

          <label className="block text-sm font-semibold">
            Grade
            <select
              className={inputClass}
              value={editing.gradeId}
              onChange={(e) => {
                const g = places.grades.find((x) => x.id === e.target.value);
                setEditing({ ...editing, gradeId: e.target.value, streamId: g?.requires_stream ? editing.streamId : "" });
              }}
            >
              <option value="">Select a grade</option>
              {places.grades.map((g) => (
                <option key={g.id} value={g.id}>Grade {g.number}</option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-semibold">
            Stream
            <select
              className={inputClass}
              value={editing.streamId}
              disabled={!needsStream}
              onChange={(e) => setEditing({ ...editing, streamId: e.target.value })}
            >
              <option value="">{needsStream ? "Select a stream" : "Not needed for this grade"}</option>
              {places.streams.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </label>

          <div className="flex flex-wrap gap-2">
            <Button disabled={busyId !== null} onClick={savePlacement}>Save</Button>
            <Button variant="secondary" disabled={busyId !== null} onClick={() => setEditing(null)}>Cancel</Button>
          </div>
        </Card>
      )}

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        {statusTabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setStatus(t.key)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold min-h-[44px] ${
              status === t.key ? "border-ink bg-ink text-white" : "border-line bg-white"
            }`}
          >
            {t.label} ({countOf(t.key)})
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <select className={inputClass} value={String(gradeFilter)} onChange={(e) => {
          const v = e.target.value;
          setGradeFilter(v === "all" || v === "none" ? v : Number(v));
        }}>
          <option value="all">All grades</option>
          {places?.grades.map((g) => (
            <option key={g.id} value={g.number}>Grade {g.number}</option>
          ))}
          <option value="none">Not placed</option>
        </select>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, email, ID or phone"
          className={inputClass}
        />
      </div>

      {visible.length === 0 ? (
        <EmptyState title="No students here" description="No students match this filter or search." />
      ) : (
        groups.map(({ grade, list }) => (
          <Card key={grade} className="space-y-2 p-0 overflow-hidden">
            <div className="flex items-center justify-between bg-zinc-100 px-4 py-3">
              <p className="font-display text-lg font-bold">
                {grade ? `Grade ${grade}` : "Not placed yet"}
              </p>
              <span className="text-sm text-muted">{list.length} student{list.length === 1 ? "" : "s"}</span>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-[1000px] w-full text-left text-sm">
                <thead className="bg-zinc-50 text-xs uppercase text-muted">
                  <tr>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Student ID</th>
                    <th className="px-3 py-2">Email</th>
                    <th className="px-3 py-2">Phone</th>
                    <th className="px-3 py-2">Gender</th>
                    <th className="px-3 py-2">School</th>
                    <th className="px-3 py-2">Stream</th>
                    <th className="px-3 py-2">Registered</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((s) => (
                    <tr key={s.id} className="border-t border-line align-top">
                      <td className="px-3 py-2 font-semibold">{s.full_name}</td>
                      <td className="px-3 py-2">{s.student_id ?? "—"}</td>
                      <td className="px-3 py-2">{s.email}</td>
                      <td className="px-3 py-2">{s.phone ?? "—"}</td>
                      <td className="px-3 py-2">{s.gender ?? "—"}</td>
                      <td className="px-3 py-2">{s.school_name ?? "—"}</td>
                      <td className="px-3 py-2">{s.stream ?? "—"}</td>
                      <td className="px-3 py-2">{new Date(s.created_at).toLocaleDateString()}</td>
                      <td className="px-3 py-2"><Badge tone={tone[s.status]}>{s.status}</Badge></td>
                      <td className="px-3 py-2">{statusButtons(s)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ))
      )}
    </div>
  );
}
