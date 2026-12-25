import { useEffect, useMemo, useState } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import { listOfferings, type Offering } from "@/modules/academics/academicsService";
import { COMMON, gradeOptions, streamOptions } from "@/modules/academics/subjectPicker";
import {
  listCumulative, recalculateCumulative, releaseCumulative, type CumulativeRow, type CumulativeSubject,
} from "@/modules/results/cumulativeService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

const pendingOf = (r: CumulativeRow): CumulativeSubject[] =>
  r.subjects.filter((s) => s.finished && !s.is_released);

export default function CumulativeResultsPage() {
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [loadingOfferings, setLoadingOfferings] = useState(true);

  const [grade, setGrade] = useState("");
  const [streamKey, setStreamKey] = useState("");

  const [rows, setRows] = useState<CumulativeRow[]>([]);
  const [loadingRows, setLoadingRows] = useState(false);
  const [decideId, setDecideId] = useState<string | null>(null);
  const [decisions, setDecisions] = useState<Record<string, boolean>>({});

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
  const needsStream = Number(grade) >= 11;

  // Grades 9 and 10 are "Common"; grades 11 and 12 use the stream name.
  const streamName =
    !grade ? "" : Number(grade) <= 10 ? "Common" : streams.find((s) => s.key === streamKey)?.label ?? "";

  const loadRows = async (g: number, s: string) => {
    setLoadingRows(true);
    setError(null);
    try {
      setRows(await listCumulative(g, s));
    } catch (e) {
      setError(msg(e));
    } finally {
      setLoadingRows(false);
    }
  };

  useEffect(() => {
    setDecideId(null);
    setNotice(null);
    if (!grade || !streamName) {
      setRows([]);
      return;
    }
    void loadRows(Number(grade), streamName);
  }, [grade, streamName]);

  const recalc = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const n = await recalculateCumulative(Number(grade), streamName);
      setNotice(`Recalculated ${n} student total${n === 1 ? "" : "s"}.`);
      await loadRows(Number(grade), streamName);
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const openRelease = (r: CumulativeRow) => {
    setDecideId(r.student_id);
    setDecisions({});
    setError(null);
    setNotice(null);
  };

  const confirmRelease = async (r: CumulativeRow) => {
    const list = pendingOf(r);
    if (list.some((s) => decisions[s.offering_id] === undefined)) return;

    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await releaseCumulative(
        r.student_id,
        Number(grade),
        streamName,
        list.map((s) => ({ offering_id: s.offering_id, eligible: decisions[s.offering_id] }))
      );
      setNotice(`${r.student_name}: cumulative result released.`);
      setDecideId(null);
      await loadRows(Number(grade), streamName);
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Cumulative results</h1>
        <p className="text-muted">
          Totals across all subjects, from examinations only. Release a student's cumulative result to publish it,
          and answer the certificate question for each finished subject.
        </p>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-ok">{notice}</p>}

      {loadingOfferings ? (
        <Spinner label="Loading" />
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
                  setGrade(e.target.value);
                  setStreamKey("");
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
                <select className={inputClass} value={streamKey} onChange={(e) => setStreamKey(e.target.value)}>
                  <option value="">Select a stream</option>
                  {streams.filter((s) => s.key !== COMMON).map((s) => (
                    <option key={s.key} value={s.key}>{s.label}</option>
                  ))}
                </select>
              </label>
            </Card>
          )}

          {streamName && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold">
                  Grade {grade}{needsStream ? ` · ${streamName}` : ""}
                </h2>
                <Button variant="secondary" disabled={busy} onClick={recalc}>
                  {busy ? "Working…" : "Recalculate totals"}
                </Button>
              </div>

              {loadingRows && <Spinner label="Loading totals" />}

              {!loadingRows && rows.length === 0 && (
                <EmptyState
                  title="No totals yet"
                  description="Recalculate the subject results first, then press Recalculate totals."
                />
              )}

              {rows.map((r) => {
                const pending = pendingOf(r);
                const deciding = decideId === r.student_id;
                const ready = pending.every((s) => decisions[s.offering_id] !== undefined);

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

                    <div className="space-y-1">
                      {r.subjects.map((s) => (
                        <div key={s.offering_id} className="flex items-center justify-between gap-2 text-sm">
                          <span className="font-semibold">{s.subject}</span>
                          <span className="flex items-center gap-2">
                            <span>{Number(s.percentage).toFixed(1)}%</span>
                            <Badge tone={s.passed ? "success" : "danger"}>{s.passed ? "Pass" : "Fail"}</Badge>
                            {!s.finished && <Badge tone="warning">Not finished</Badge>}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Badge tone={r.is_released ? "success" : "neutral"}>
                        {r.is_released ? "Released" : "Not released"}
                      </Badge>
                    </div>

                    {!r.is_released && (
                      <Button
                        variant="secondary"
                        disabled={busy}
                        onClick={() => (deciding ? setDecideId(null) : openRelease(r))}
                      >
                        {deciding ? "Cancel" : "Release cumulative results"}
                      </Button>
                    )}

                    {deciding && (
                      <div className="space-y-3 rounded-lg border border-line bg-page p-3">
                        {pending.length === 0 && (
                          <p className="text-sm">No finished subjects are waiting for a decision.</p>
                        )}

                        {pending.map((s) => (
                          <div key={s.offering_id} className="space-y-2">
                            <p className="font-semibold">
                              Is {r.student_name} eligible for a certificate in {s.subject}?
                            </p>
                            <div className="flex flex-wrap gap-2">
                              <Button
                                variant={decisions[s.offering_id] === true ? "primary" : "secondary"}
                                disabled={busy}
                                onClick={() => setDecisions((d) => ({ ...d, [s.offering_id]: true }))}
                              >
                                Confirm Eligible
                              </Button>
                              <Button
                                variant={decisions[s.offering_id] === false ? "primary" : "secondary"}
                                disabled={busy}
                                onClick={() => setDecisions((d) => ({ ...d, [s.offering_id]: false }))}
                              >
                                Not Eligible
                              </Button>
                            </div>
                          </div>
                        ))}

                        <Button disabled={busy || !ready} onClick={() => confirmRelease(r)}>
                          {busy ? "Releasing…" : "Confirm and release"}
                        </Button>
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
