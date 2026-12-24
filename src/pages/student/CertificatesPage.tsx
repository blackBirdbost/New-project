import { StudentReports } from "@/features/reports/SubjectReports";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import { claimExam, claimTraining, getMyOptions, type MyOptions } from "@/modules/certificates/certificateService";

export default function StudentCertificatesPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<MyOptions | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    getMyOptions().then(setData).catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load certificates."));
  }, []);

  const claim = async (key: string, fn: () => Promise<string>) => {
    setBusy(key);
    setError(null);
    try {
      navigate(`/student/certificates/${await fn()}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not issue the certificate.");
      setBusy(null);
    }
  };

  if (!data) return <div className="space-y-3">{error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p> : <Spinner label="Loading certificates" />}</div>;

  const training = data.training.filter((t) => !t.has_certificate);
  const nothing = data.certificates.length === 0 && data.exam_claims.length === 0 && training.length === 0;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Certificates</h1>
      <StudentReports />
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}

      {data.exam_claims.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-bold">Ready to claim</h2>
          {data.exam_claims.map((c) => (
            <Card key={c.attempt_id} className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold">{c.exam_title}</p>
                <p className="text-sm text-muted">{c.subject} · you scored {Math.round(c.percentage)}%</p>
              </div>
              <Button disabled={busy === c.attempt_id} onClick={() => claim(c.attempt_id, () => claimExam(c.attempt_id))}>Get certificate</Button>
            </Card>
          ))}
        </section>
      )}

      {training.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-bold">Training achievement</h2>
          {training.map((t) => (
            <Card key={t.offering_id} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{t.subject} · Grade {t.grade}</p>
                  <p className="text-sm text-muted">
                    {t.sessions} of {t.min_sessions} practice sessions · average {Math.round(t.average)}% (needs {t.min_average}%)
                  </p>
                </div>
                {t.eligible
                  ? <Button disabled={busy === t.offering_id} onClick={() => claim(t.offering_id, () => claimTraining(t.offering_id))}>Get certificate</Button>
                  : <Badge tone="warning">Keep practicing</Badge>}
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-line" aria-hidden>
                <div className="h-full bg-ink" style={{ width: `${Math.min(100, (t.sessions / t.min_sessions) * 100)}%` }} />
              </div>
            </Card>
          ))}
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-lg font-bold">My certificates</h2>
        {data.certificates.length === 0 && <p className="text-sm text-muted">You have not earned a certificate yet.</p>}
        {data.certificates.map((c) => (
          <Link key={c.id} to={`/student/certificates/${c.id}`} className="block">
            <Card className="flex items-center justify-between gap-3 hover:border-ink">
              <div className="min-w-0">
                <p className="font-semibold">{c.title}</p>
                <p className="text-sm text-muted">{c.subject_name ? `${c.subject_name} · ` : ""}{new Date(c.issued_at).toLocaleDateString()} · {c.certificate_number}</p>
              </div>
              <Badge tone={c.status === "valid" ? "success" : "danger"}>{c.status}</Badge>
            </Card>
          </Link>
        ))}
      </section>

      {nothing && (
        <EmptyState title="No certificates yet" description="Pass an examination that awards a certificate, or complete enough practice sessions in a subject." />
      )}
    </div>
  );
}
