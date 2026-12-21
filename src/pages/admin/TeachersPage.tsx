import { useCallback, useEffect, useMemo, useState } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import { listOfferings, type Offering } from "@/modules/academics/academicsService";
import {
  listTeachers, setTeacherAssignment, setTeacherStatus, type TeacherRow,
} from "@/modules/teachers/teacherService";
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

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<TeacherRow[]>([]);
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("pending");
  const [query, setQuery] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setTeachers(await listTeachers());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load teachers.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    listOfferings()
      .then(setOfferings)
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load subjects."));
  }, [load]);

  const groups = useMemo(() => {
    const map = new Map<string, Offering[]>();
    offerings.forEach((o) => {
      const key = `Grade ${o.grade} · ${o.stream ?? "Common"}`;
      map.set(key, [...(map.get(key) ?? []), o]);
    });
    return [...map.entries()];
  }, [offerings]);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: teachers.length, pending: 0, approved: 0, rejected: 0, suspended: 0 };
    teachers.forEach((t) => { c[t.status] += 1; });
    return c;
  }, [teachers]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return teachers.filter((t) => {
      if (filter !== "all" && t.status !== filter) return false;
      if (!q) return true;
      return [t.full_name, t.email].some((v) => v.toLowerCase().includes(q));
    });
  }, [teachers, filter, query]);

  const setStatus = async (t: TeacherRow, status: AccountStatus, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusyKey(t.id);
    setError(null);
    try {
      await setTeacherStatus(t.id, status);
      setTeachers((prev) => prev.map((x) => (x.id === t.id ? { ...x, status } : x)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusyKey(null);
    }
  };

  const toggleSubject = async (t: TeacherRow, offeringId: string, assigned: boolean) => {
    const key = `${t.id}:${offeringId}`;
    setBusyKey(key);
    setError(null);
    try {
      await setTeacherAssignment(t.id, offeringId, !assigned);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update subjects.");
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Teachers</h1>
        <p className="text-muted">Approve teachers who signed up, then choose the subjects each one teaches.</p>
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setFilter(t.key)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold min-h-[44px] ${
              filter === t.key ? "border-ink bg-ink text-white" : "border-line bg-white text-text"
            }`}
          >
            {t.label} ({counts[t.key]})
          </button>
        ))}
      </div>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search by name or email"
        className="w-full rounded-lg border border-line bg-white px-3 py-2.5"
      />

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}

      {loading ? (
        <Spinner label="Loading teachers" />
      ) : visible.length === 0 ? (
        <EmptyState title="No teachers here" description="No teachers match this filter or search." />
      ) : (
        <div className="space-y-3">
          {visible.map((t) => (
            <Card key={t.id} className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-bold">{t.full_name}</p>
                  <p className="truncate text-sm text-muted">{t.email}</p>
                </div>
                <Badge tone={tone[t.status]}>{t.status}</Badge>
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                <dt className="text-muted">School</dt>
                <dd>{t.school_name ?? "—"}</dd>
                <dt className="text-muted">Phone</dt>
                <dd>{t.phone ?? "—"}</dd>
                <dt className="text-muted">Registered</dt>
                <dd>{new Date(t.created_at).toLocaleDateString()}</dd>
              </dl>

              <div>
                <p className="text-sm font-semibold">Subjects</p>
                {t.assignments.length === 0 ? (
                  <p className="text-sm text-muted">No subjects assigned yet.</p>
                ) : (
                  <div className="mt-1 flex flex-wrap gap-2">
                    {t.assignments.map((a) => (
                      <span key={a.id} className="rounded-full bg-ink-tint px-3 py-1 text-xs font-semibold text-ink-dark">
                        {a.subject} · G{a.grade}{a.stream ? ` ${a.stream}` : ""}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {openId === t.id && (
                <div className="space-y-3 rounded-lg border border-line p-3">
                  {groups.length === 0 && <p className="text-sm text-muted">No subjects exist yet.</p>}
                  {groups.map(([title, items]) => (
                    <div key={title} className="space-y-1">
                      <p className="text-sm font-semibold">{title}</p>
                      {items.map((o) => {
                        const checked = t.assignments.some((a) => a.offering_id === o.id);
                        const key = `${t.id}:${o.id}`;
                        return (
                          <label key={o.id} className="flex items-center gap-3 min-h-[44px] text-sm">
                            <input
                              type="checkbox"
                              className="h-5 w-5"
                              checked={checked}
                              disabled={busyKey === key}
                              onChange={() => toggleSubject(t, o.id, checked)}
                            />
                            {o.subjectName}
                          </label>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {t.status !== "approved" && (
                  <Button disabled={busyKey === t.id} onClick={() => setStatus(t, "approved")}>
                    {t.status === "suspended" ? "Reactivate" : "Approve"}
                  </Button>
                )}
                {t.status === "pending" && (
                  <Button
                    variant="secondary"
                    disabled={busyKey === t.id}
                    onClick={() => setStatus(t, "rejected", `Reject ${t.full_name}?`)}
                  >
                    Reject
                  </Button>
                )}
                {t.status === "approved" && (
                  <Button
                    variant="secondary"
                    disabled={busyKey === t.id}
                    onClick={() => setStatus(t, "suspended", `Suspend ${t.full_name}? They will lose access immediately.`)}
                  >
                    Suspend
                  </Button>
                )}
                <Button variant="ghost" onClick={() => setOpenId(openId === t.id ? null : t.id)}>
                  {openId === t.id ? "Hide subjects" : "Manage subjects"}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
