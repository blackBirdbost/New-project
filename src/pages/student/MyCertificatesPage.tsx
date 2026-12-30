
import { useEffect, useState } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import { buildCertificatePdf } from "@/modules/results/pdfBuilder";
import {
  getCertificate,
  getOfficialResults,
  type OfficialSubject,
} from "@/modules/results/studentOfficialService";

const msg = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong.";

export default function MyCertificatesPage() {
  const [subjects, setSubjects] = useState<OfficialSubject[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getOfficialResults()
      .then((d) => setSubjects(d.subjects))
      .catch((e) => setError(msg(e)))
      .finally(() => setLoading(false));
  }, []);

  // View or download an existing certificate.
  const openCertificate = async (
    s: OfficialSubject,
    mode: "view" | "download"
  ) => {
    setBusyId(s.offering_id);
    setError(null);

    try {
      const c = await getCertificate(s.offering_id);

      await buildCertificatePdf(
        {
          student: c.student,
          subject: c.subject,
          grade: c.grade,
          stream: c.stream,
          marks_obtained: c.marks_obtained,
          total_marks: c.total_marks,
          percentage: c.percentage,
          passed: c.passed,
          certificate_code: c.certificate_code,
          released_at: c.released_at,
        },
        mode
      );
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return <Spinner label="Loading certificates" />;
  }

  const eligible = subjects.filter(
    (s) => s.certificate_status === "eligible"
  );

  const notEligible = subjects.filter(
    (s) => s.certificate_status === "not_eligible"
  );

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">
          My certificates
        </h1>

        <p className="text-muted">
          One certificate per subject. A certificate appears here only after your school releases it.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad"
        >
          {error}
        </p>
      )}

      {eligible.length === 0 && notEligible.length === 0 && (
        <EmptyState
          title="No certificates yet"
          description="Finish all exams in a subject to become eligible."
        />
      )}

      {/* Eligible certificates */}
      {eligible.map((s) => (
        <Card
          key={s.offering_id}
          className="space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-lg font-bold">
                {s.subject}
              </p>

              <p className="text-sm text-muted">
                Grade {s.grade} · {s.stream}
              </p>
            </div>

            <Badge tone="success">
              Eligible
            </Badge>
          </div>

          {/* NEW: View and Download buttons */}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              disabled={busyId !== null}
              onClick={() => openCertificate(s, "view")}
            >
              {busyId === s.offering_id
                ? "Preparing…"
                : "View certificate"}
            </Button>

            <Button
              disabled={busyId !== null}
              onClick={() => openCertificate(s, "download")}
            >
              Download certificate
            </Button>
          </div>
        </Card>
      ))}

      {/* Not eligible certificates */}
      {notEligible.map((s) => (
        <Card
          key={s.offering_id}
          className="space-y-2"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-lg font-bold">
                {s.subject}
              </p>

              <p className="text-sm text-muted">
                Grade {s.grade} · {s.stream}
              </p>
            </div>

            <Badge tone="neutral">
              Not eligible
            </Badge>
          </div>

          <p className="text-sm text-muted">
            This subject does not qualify for a certificate. Your subject result is still available under Official results.
          </p>
        </Card>
      ))}
    </div>
  );
}
