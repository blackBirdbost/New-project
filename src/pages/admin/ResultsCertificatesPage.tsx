import { useEffect, useMemo, useState } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import { listOfferings, type Offering } from "@/modules/academics/academicsService";
import { COMMON, gradeOptions, streamOptions, subjectOptions } from "@/modules/academics/subjectPicker";
import {
  listSubjectResults, recalculateSubject, releaseSubjectResult, type SubjectResultRow,
} from "@/modules/results/resultsAdminService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

const certLabel = (s: SubjectResultRow["certificate_status"]) =>
  s === "eligible" ? "Eligible" : s === "not_eligible" ? "Not eligible" : "Not decided";

const certTone = (s: SubjectResultRow["certificate_status"]) =>
  s === "eligible" ? "success" : s === "not_eligible" ? "danger" : "neutral";

export default function ResultsCertificatesPage() {
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [loadingOfferings, setLoadingOfferings] = useState(true);

  const [grade, setGrade] = useState("");
  const [streamKey, setStreamKey] = useState("");
  const [offeringId, setOfferingId] = useState("");
  const [search, setSearch] = useState("");

  const [rows, setRows] = useState<SubjectResultRow[]>([]);
  const [loadingRows, setLoadingRows] = useState(false);
  const [decideId, setDecideId] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    listOfferings()
      .then(setOfferings)
      .catch((e) => setError(msg(e)))
      .finally(() => setLoadingOfferings(false));
  }, []);

  const grades = useMemo(() => gradeOptions(offerings), [offerings]);
  const streams = useMemo(() => (grade ? streamOptions(offerings, Number(grade)) : []), [offerings, grade]);
  const subjects = useMemo(
    () => (grade && streamKey ? subjectOptions(offerings, Number(grade), streamKey) : []),
    [offerings, grade, streamKey]
  );
  const needsStream = Number(grade) >= 11;
  const chosen = subjects.find((s) => s.offeringId === offeringId);

  const loadRows = async (id: string) => {
    setLoadingRows(true);
    setError(null);
    try {
      setRows(await listSubjectResults(id));
    } catch (e) {
      setError(msg(e));
    } finally {
      setLoadingRows(false);
    }
  };

  useEffect(() => {
    setDecideId(null);
    setNotice(null);
    if (!offeringId) {
      setRows([]);
      return;
    }
    void loadRows(offeringId);
  }, [offeringId]);

  const recalc = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const n = await recalculateSubject(offeringId);
      setNotice(`Recalculated ${n} student result${n === 1 ? "" : "s"} from the examinations.`);
      await loadRows(offeringId);
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const release = async (r: SubjectResultRow, eligible: boolean) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await releaseSubjectResult(r.student_id, offeringId, eligible);
      setNotice(
        `${r.student_name}: ${chosen?.label ?? "subject"} result released. ${
          eligible ? "Marked eligible for the certificate." : "Marked not eligible."
        }`
      );
      setDecideId(null);
      await loadRows(offeringId);
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const term = search.trim().toLowerCase();
  const shown = rows.filter(
    (r) => !term || r.student_name.toLowerCase().includes(term) || (r.student_code ?? "").toLowerCase().includes(term)
  );

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Results and certificates</h1>
        <p className="text-muted">
          Subject results come from examinations only. Pass is above 50%. Release a result to show it to the student,
          and decide certificate eligibility at the same time.
        </p>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-ok">{notice}</p>}

      {loadingOfferings ? (
        <Spinner label="Loading subjects" />
      ) : (
        <>
          <Card className="space-y-4">
            <h2 className="text-lg font-bold">1. Grade</h2>
            <label className="block text-sm font-semibold">
              Grade
              <select
                className={inputClass}
                value={grade}
                onChange={(e) => {
                  const v = e.target.value;
                  setGrade(v);
                  setStreamKey(v && Number(v) <= 10 ? COMMON : "");
                  setOfferingId("");
                }}
              >
                <option value="">Select a grade</option>
                {grades.map((g) => (
                  <option key={g} value={g}>Grade {g}</option>
                ))}
              </select>
            </label>
          </Card>

          {needsStream && (
            <Card className="space-y-4">
              <h2 className="text-lg font-bold">2. Stream</h2>
              <label className="block text-sm font-semibold">
                Stream
                <select
                  className={inputClass}
                  value={streamKey}
                  disabled={!grade}
                  onChange={(e) => {
                    setStreamKey(e.target.value);
                    setOfferingId("");
                  }}
                >
                  <option value="">Select a stream</option>
                  {streams.filter((s) => s.key !== COMMON).map((s) => (
                    <option key={s.key} value={s.key}>{s.label}</option>
                  ))}
                </select>
              </label>
            </Card>
          )}

          <Card className="space-y-4">
            <h2 className="text-lg font-bold">{needsStream ? "3" : "2"}. Subject</h2>
            <label className="block text-sm font-semibold">
              Subject
              <select
                className={inputClass}
                value={offeringId}
                disabled={!streamKey}
                onChange={(e) => setOfferingId(e.target.value)}
              >
                <option value="">{streamKey ? "Select a subject" : "Choose a grade first"}</option>
                {subjects.map((s) => (
                  <option key={s.offeringId} value={s.offeringId}>{s.label}</option>
                ))}
              </select>
            </label>
          </Card>

          {offeringId && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold">Students in {chosen?.label}</h2>
                <Button variant="secondary" disabled={busy} onClick={recalc}>
                  {busy ? "Working…" : "Recalculate results"}
                </Button>
              </div>

              <input
                className={inputClass}
                value={search}
                placeholder="Search by name or student ID"
                onChange={(e) => setSearch(e.target.value)}
              />

              {loadingRows && <Spinner label="Loading results" />}

              {!loadingRows && shown.length === 0 && (
                <EmptyState
                  title="No results yet"
                  description="Press Recalculate results to build them from the examinations in this subject."
                />
              )}

              {shown.map((r) => {
                const finished = r.exams_published > 0 && r.exams_finished >= r.exams_published;
                const deciding = decideId === r.student_id;

                return (
                  <Card key={r.student_id} className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold">{r.student_name}</p>
                        <p className="text-sm text-muted">{r.student_code ?? "No student ID"}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-display text-xl font-bold">{Number(r.percentage).toFixed(1)}%</p>
                        <p className="text-sm text-muted">
                          {Number(r.marks_obtained)} of {Number(r.total_marks)} marks
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Badge tone={r.passed ? "success" : "danger"}>{r.passed ? "Pass" : "Fail"}</Badge>
                      <Badge tone={finished ? "success" : "warning"}>
                        {r.exams_finished} of {r.exams_published} exams finished
                      </Badge>
                      <Badge tone={r.is_released ? "success" : "neutral"}>
                        {r.is_released ? "Released" : "Not released"}
                      </Badge>
                      {r.is_released && (
                        <Badge tone={certTone(r.certificate_status)}>{certLabel(r.certificate_status)}</Badge>
                      )}
                    </div>

                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={() => setDecideId(deciding ? null : r.student_id)}
                    >
                      {deciding ? "Cancel" : r.is_released ? "Change eligibility" : "Release result"}
                    </Button>

                    {deciding && (
                      <div className="space-y-3 rounded-lg border border-line bg-page p-3">
                        <p className="font-semibold">
                          Is {r.student_name} eligible for a certificate in {chosen?.label}?
                        </p>
                        {!finished && (
                          <p className="text-sm text-muted">
                            The student has finished {r.exams_finished} of {r.exams_published} published exams.
                            Eligible becomes available when all exams are finished.
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2">
                          <Button disabled={busy || !finished} onClick={() => release(r, true)}>
                            Confirm Eligible
                          </Button>
                          <Button variant="secondary" disabled={busy} onClick={() => release(r, false)}>
                            Not Eligible
                          </Button>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })}
            </section>
          )}
        </>
      )}
    </div>
  );
}
