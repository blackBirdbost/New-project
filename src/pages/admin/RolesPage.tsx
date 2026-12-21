import { useCallback, useEffect, useMemo, useState } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import {
  listRoleAccounts, setAccountRole, type ManagedRole, type RoleAccount,
} from "@/modules/roles/roleService";

type Filter = "all" | "super_admin" | "teacher" | "student";

const filters: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "super_admin", label: "Super admins" },
  { key: "teacher", label: "Teachers" },
  { key: "student", label: "Students" },
];

const roleLabel: Record<string, string> = {
  super_admin: "Super admin",
  teacher: "Teacher",
  student: "Student",
};

const roleTone: Record<string, "success" | "neutral" | "warning"> = {
  super_admin: "success",
  teacher: "neutral",
  student: "warning",
};

export default function RolesPage() {
  const [accounts, setAccounts] = useState<RoleAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setAccounts(await listRoleAccounts());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load accounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: accounts.length, super_admin: 0, teacher: 0, student: 0 };
    accounts.forEach((a) => {
      a.roles.forEach((r) => {
        if (r in c) c[r as Filter] += 1;
      });
    });
    return c;
  }, [accounts]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return accounts.filter((a) => {
      if (filter !== "all" && !a.roles.includes(filter)) return false;
      if (!q) return true;
      return [a.full_name, a.email].some((v) => v.toLowerCase().includes(q));
    });
  }, [accounts, filter, query]);

  const toggle = async (a: RoleAccount, role: ManagedRole) => {
    const has = a.roles.includes(role);
    const label = roleLabel[role];

    if (has && !window.confirm(`Remove ${label.toLowerCase()} access from ${a.full_name}?`)) return;

    const key = `${a.id}:${role}`;
    setBusyKey(key);
    setError(null);
    setNotice(null);

    try {
      await setAccountRole(a.id, role, !has);
      setAccounts((prev) =>
        prev.map((x) =>
          x.id === a.id
            ? { ...x, roles: has ? x.roles.filter((r) => r !== role) : [...x.roles, role] }
            : x
        )
      );
      setNotice(`${a.full_name}: ${label} ${has ? "removed" : "added"}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not change the role.");
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Roles</h1>
        <p className="text-muted">Give or remove teacher and super admin access. Students keep their student role.</p>
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold min-h-[44px] ${
              filter === f.key ? "border-ink bg-ink text-white" : "border-line bg-white text-text"
            }`}
          >
            {f.label} ({counts[f.key]})
          </button>
        ))}
      </div>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search by name or email"
        className={inputClass}
      />

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-ok">{notice}</p>}

      {loading ? (
        <Spinner label="Loading accounts" />
      ) : visible.length === 0 ? (
        <EmptyState title="No accounts here" description="No accounts match this filter or search." />
      ) : (
        <div className="space-y-3">
          {visible.map((a) => (
            <Card key={a.id} className="space-y-3">
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-bold">{a.full_name}</p>
                <p className="truncate text-sm text-muted">{a.email}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                {a.roles.length === 0 ? (
                  <span className="text-sm text-muted">No roles</span>
                ) : (
                  a.roles.map((r) => (
                    <Badge key={r} tone={roleTone[r] ?? "neutral"}>
                      {roleLabel[r] ?? r}
                    </Badge>
                  ))
                )}
                <span className="text-sm text-muted">· account {a.status}</span>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  variant={a.roles.includes("teacher") ? "secondary" : "primary"}
                  disabled={busyKey === `${a.id}:teacher`}
                  onClick={() => toggle(a, "teacher")}
                >
                  {a.roles.includes("teacher") ? "Remove teacher" : "Make teacher"}
                </Button>

                <Button
                  variant="ghost"
                  disabled={busyKey === `${a.id}:super_admin`}
                  onClick={() => toggle(a, "super_admin")}
                >
                  {a.roles.includes("super_admin") ? "Remove super admin" : "Make super admin"}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
