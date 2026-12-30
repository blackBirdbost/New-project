import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import { buildCumulativePdf } from "@/modules/results/pdfBuilder";
import {
  getOfficialResults,
  type OfficialCumulative,
  type OfficialResults,
} from "@/modules/results/studentOfficialService";

const msg = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong.";

export default function OfficialResultsPage() {
  const [data, setData] = useState<OfficialResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCumulative, setShowCumulative] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getOfficialResults()
      .then(setData)
      .catch((e) => setError(msg(e)))
      .finally(() => setLoading(false));
  }, []);

  const openCumulative = async (
    c: OfficialCumulative,
    mode: "view" | "download"
  ) => {
    if (!data) return;

    setBusy(true);
    setError(null);

    try {
      await buildCumulativePdf(
        {
          student: data.student,
          grade: c.grade,
          stream: c.stream,
          cumulative: c,
          subjects: data.subjects.filter(
            (s) => s.grade === c.grade && s.stream === c.stream
          ),
        },
        mode
      );
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner label="Loading results" />;

  const subjects = data?.subjects ?? [];
  const cumulative = data?.cumulative ?? [];

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Official results</h1>
        <p className="text-muted">
          Results released by your school. Pass is above 50%.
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

      <Button
        variant="secondary"
        onClick={() => setShowCumulative((v) => !v)}
      >
        {showCumulative
          ? "Hide cumulative results"
          : "Cumulative results"}
      </Button>

      {showCumulative && (
        <section className="space-y-3">
          {cumulative.length === 0 ? (
            <Card>
              <p className="text-sm">
                Your cumulative result has not been released yet.
              </p>
            </Card>
          ) : (
            cumulative.map((c) => (
              <Card
                key={`${c.grade}-${c.stream}`}
                className="space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-lg font-bold">
                      Grade {c.grade} · {c.stream}
                    </p>
                    <p className="text-sm text-muted">
                      {c.subjects_passed} of {c.subjects_total} subjects passed
                    </p>
                  </div>

                  <p className="font-display text-2xl font-bold">
                    {Number(c.percentage).toFixed(1)}%
                  </p>
                </div>

                <p className="text-sm text-muted">
                  {Number(c.marks_obtained)} of {Number(c.total_marks)} marks
                </p>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() => openCumulative(c, "view")}
                  >
                    {busy ? "Preparing…" : "View result"}
                  </Button>

                  <Button
                    disabled={busy}
                    onClick={() => openCumulative(c, "download")}
                  >
                    Download cumulative PDF
                  </Button>
                </div>
              </Card>
            ))
          )}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Subjects</h2>

        {subjects.length === 0 && (
          <EmptyState
            title="No released results yet"
            description="Your subject results appear here after your school releases them."
          />
        )}

        {subjects.map((s) => (
          <Card key={s.offering_id} className="space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display text-base font-bold">
                  {s.subject}
                </p>
                <p className="text-sm text-muted">
                  Grade {s.grade} · {s.stream}
                </p>
              </div>

              <div className="shrink-0 text-right">
                <p className="font-display text-xl font-bold">
                  {Number(s.percentage).toFixed(1)}%
                </p>
                <p className="text-sm text-muted">
                  {Number(s.marks_obtained)} of {Number(s.total_marks)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Badge tone={s.passed ? "success" : "danger"}>
                {s.passed ? "Pass" : "Fail"}
              </Badge>

              {s.certificate_status === "eligible" && (
                <Badge tone="success">Certificate available</Badge>
              )}

              {s.certificate_status === "not_eligible" && (
                <Badge tone="neutral">No certificate</Badge>
              )}
            </div>
          </Card>
        ))}

        {subjects.some(
          (s) => s.certificate_status === "eligible"
        ) && (
          <Link
            to="/student/my-certificates"
            className="text-sm font-semibold underline"
          >
            Go to My certificates
          </Link>
        )}
      </section>
    </div>
  );
}
