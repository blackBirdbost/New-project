import { AdminReports } from "@/features/reports/SubjectReports";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import { listAllCertificates, revokeCertificate, type AdminCert } from "@/modules/certificates/certificateService";

type Filter = "all" | "valid" | "revoked";
const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

export default function AdminCertificatesPage() {
  const [items, setItems] = useState<AdminCert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [revokeId, setRevokeId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => listAllCertificates().then(setItems).catch((e) => setError(msg(e))).finally(() => setLoading(false));
  useEffect(() => {
    load();
  }, []);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((c) => {
      if (filter !== "all" && c.status !== filter) return false;
      if (!q) return true;
      return [c.student_name, c.student_code ?? "", c.certificate_number].some((v) => v.toLowerCase().includes(q));
    });
  }, [items, search, filter]);

  const revoke = async () => {
    if (!revokeId) return;
    if (!window.confirm("Revoke this certificate? This cannot be undone.")) return;
    setBusy(true);
    setError(null);
    try {
      await revokeCertificate(revokeId, reason);
      setRevokeId(null);
      setReason("");
      await load();
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Certificates</h1>
      <AdminReports />
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}

      <input type="search" className={inputClass} placeholder="Search by student name, ID or certificate number" value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="flex gap-2">
        {(["all", "valid", "revoked"] as Filter[]).map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`rounded-full border px-4 py-2 text-sm font-semibold capitalize min-h-[44px] ${filter === f ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner label="Loading certificates" />
      ) : visible.length === 0 ? (
        <EmptyState title="No certificates" description="Certificates appear here after students claim them." />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {visible.map((c) => (
            <Card key={c.id} className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-display text-lg font-bold">{c.student_name}</p>
                  <p className="text-sm text-muted">{c.student_code ?? "No student ID"} · Grade {c.grade_number}</p>
                </div>
                <Badge tone={c.status === "valid" ? "success" : "danger"}>{c.status}</Badge>
              </div>
              <p className="text-sm">{c.title}{c.subject_name ? ` · ${c.subject_name}` : ""}</p>
              <p className="text-sm text-muted">{c.certificate_number} · {new Date(c.issued_at).toLocaleDateString()} · verified {c.verifications} time{c.verifications === 1 ? "" : "s"}</p>
              {c.revoked_reason && <p className="text-sm text-bad">Revoked: {c.revoked_reason}</p>}

              {revokeId === c.id ? (
                <div className="space-y-2">
                  <textarea className={inputClass} rows={2} placeholder="Reason for revoking" value={reason} onChange={(e) => setReason(e.target.value)} />
                  <div className="flex gap-2">
                    <Button disabled={busy || reason.trim().length < 3} onClick={revoke}>Revoke</Button>
                    <Button variant="secondary" onClick={() => { setRevokeId(null); setReason(""); }}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <Link to={`/admin/certificates/${c.id}`} className="inline-flex min-h-[44px] items-center font-semibold text-ink">View</Link>
                  {c.status === "valid" && <Button variant="ghost" onClick={() => setRevokeId(c.id)}>Revoke</Button>}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
