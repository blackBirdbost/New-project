import { useEffect, useState } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import { listAudit, listAuditActions, type AuditRow } from "@/modules/audit/auditService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

// Turns "set_account_status" into "Set account status" for display.
const pretty = (s: string) => {
  const t = s.replace(/_/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
};

const tone = (action: string): "success" | "warning" | "danger" | "neutral" => {
  if (/delete|reject|suspend/.test(action)) return "danger";
  if (/approve|publish|save|create|import|add/.test(action)) return "success";
  if (/update|set|change|rename|role/.test(action)) return "warning";
  return "neutral";
};

// Shows the details in plain words, for example { status: "approved" } becomes "status: approved".
const detailsText = (d: Record<string, unknown> | null) => {
  if (!d || Object.keys(d).length === 0) return "";
  return Object.entries(d)
    .map(([k, v]) => `${k.replace(/_/g, " ")}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
    .join(" · ");
};

export default function AuditPage() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [actions, setActions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [action, setAction] = useState("");

  const load = async (search: string, act: string) => {
    setBusy(true);
    setError(null);
    try {
      setRows(await listAudit(search, act));
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    listAuditActions().then(setActions).catch((e) => setError(msg(e)));
    void load("", "");
  }, []);

  // Search after a short pause, so typing does not run a query on every letter.
  useEffect(() => {
    const t = setTimeout(() => void load(query, action), 350);
    return () => clearTimeout(t);
  }, [query, action]);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Audit logs</h1>
        <p className="text-muted">
          A record of what administrators changed, newest first. The latest 200 entries are shown.
        </p>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}

      <div className="grid gap-2 sm:grid-cols-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by person, action or detail"
          className={inputClass}
        />
        <select className={inputClass} value={action} onChange={(e) => setAction(e.target.value)}>
          <option value="">All actions</option>
          {actions.map((a) => (
            <option key={a} value={a}>{pretty(a)}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <Spinner label="Loading audit logs" />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No entries found"
          description="Changes made by administrators will appear here."
        />
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <Card key={r.id} className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{pretty(r.action)}</p>
                  <p className="text-sm text-muted">
                    by {r.actor}
                    {r.target_name ? ` · ${r.target_name}` : ""}
                  </p>
                </div>
                <Badge tone={tone(r.action)}>{r.action.split("_")[0]}</Badge>
              </div>

              <p className="text-xs text-muted">
                {new Date(r.created_at).toLocaleString()}
              </p>

              {detailsText(r.details) && (
                <p className="rounded-lg bg-zinc-50 px-3 py-2 text-sm break-words">{detailsText(r.details)}</p>
              )}
            </Card>
          ))}
        </div>
      )}

      {!loading && rows.length > 0 && (
        <div className="text-center">
          <Button variant="secondary" disabled={busy} onClick={() => void load(query, action)}>
            Refresh
          </Button>
        </div>
      )}
    </div>
  );
}
