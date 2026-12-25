import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import { listOfferings, type Offering } from "@/modules/academics/academicsService";
import { COMMON, gradeOptions, streamOptions, subjectOptions } from "@/modules/academics/subjectPicker";
import {
  createMockExam, deleteMockExam, grantMockRetake, importMockQuestions, listMockAttempts,
  listMockExams, parseMockCsv, restartMockExam, revokeMockRetake, setMockPublished,
  type MockAttempt, type MockExam, type MockQuestionInput,
} from "@/modules/mock/mockService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

export default function MockExamAdminPage() {
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [loadingOfferings, setLoadingOfferings] = useState(true);

  const [grade, setGrade] = useState("");
  const [streamKey, setStreamKey] = useState("");
  const [offeringId, setOfferingId] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [duration, setDuration] = useState("60");

  const [mocks, setMocks] = useState<MockExam[]>([]);
  const [loadingMocks, setLoadingMocks] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [attempts, setAttempts] = useState<MockAttempt[]>([]);
  const [loadingAttempts, setLoadingAttempts] = useState(false);

  const [restartId, setRestartId] = useState<string | null>(null);
  const [restartAttempts, setRestartAttempts] = useState<MockAttempt[]>([]);
  const [loadingRestart, setLoadingRestart] = useState(false);

  const [fileKey, setFileKey] = useState(0);
  const [pending, setPending] = useState<MockQuestionInput[] | null>(null);
  const [pendingErrors, setPendingErrors] = useState<{ row: number; message: string }[]>([]);
  const [pendingFatal, setPendingFatal] = useState<string | null>(null);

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
  const chosenSubject = subjects.find((s) => s.offeringId === offeringId);

  const selected = mocks.find((m) => m.id === selectedId) ?? null;

  useEffect(() => {
    if (!offeringId) {
      setMocks([]);
      setSelectedId(null);
      setRestartId(null);
      return;
    }
    let active = true;
    setLoadingMocks(true);
    listMockExams(offeringId)
      .then((rows) => { if (active) setMocks(rows); })
      .catch((e) => { if (active) setError(msg(e)); })
      .finally(() => { if (active) setLoadingMocks(false); });
    return () => { active = false; };
  }, [offeringId]);

  useEffect(() => {
    if (!selectedId) {
      setAttempts([]);
      return;
    }
    let active = true;
    setLoadingAttempts(true);
    listMockAttempts(selectedId)
      .then((rows) => { if (active) setAttempts(rows); })
      .catch((e) => { if (active) setError(msg(e)); })
      .finally(() => { if (active) setLoadingAttempts(false); });
    return () => { active = false; };
  }, [selectedId]);

  const clearPending = () => {
    setPending(null);
    setPendingErrors([]);
    setPendingFatal(null);
    setFileKey((k) => k + 1);
  };

  const chooseGrade = (value: string) => {
    setGrade(value);
    setStreamKey(value && Number(value) <= 10 ? COMMON : "");
    setOfferingId("");
    setSelectedId(null);
    setRestartId(null);
    clearPending();
  };

  const chooseStream = (value: string) => {
    setStreamKey(value);
    setOfferingId("");
    setSelectedId(null);
    setRestartId(null);
    clearPending();
  };

  const chooseSubject = (value: string) => {
    setOfferingId(value);
    setSelectedId(null);
    setRestartId(null);
    clearPending();
  };

  const create = async () => {
    const minutes = Number(duration);
    if (!offeringId) return;
    if (title.trim().length < 2) {
      setError("Enter a title for the mock exam.");
      return;
    }
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 300) {
      setError("Duration must be a whole number from 5 to 300 minutes.");
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const id = await createMockExam({ offeringId, title, description, durationMinutes: minutes });
      setTitle("");
      setDescription("");
      setDuration("60");
      setMocks(await listMockExams(offeringId));
      setSelectedId(id);
      setNotice("Mock exam created. Upload its questions below, then publish it.");
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    clearPending();
    setError(null);
    setNotice(null);
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setError("The file is larger than 3 MB.");
      return;
    }
    try {
      const parsed = parseMockCsv(await file.text());
      setPendingFatal(parsed.fatal);
      setPendingErrors(parsed.errors);
      setPending(parsed.fatal ? null : parsed.rows);
    } catch (err) {
      setError(msg(err));
    }
  };

  const uploadQuestions = async () => {
    if (!selected || !pending || pending.length === 0) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const added = await importMockQuestions(selected.id, pending);
      setNotice(`${added} question${added === 1 ? "" : "s"} added to "${selected.title}".`);
      clearPending();
      setMocks(await listMockExams(offeringId));
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const togglePublish = async (m: MockExam) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await setMockPublished(m.id, !m.is_published);
      setMocks((prev) => prev.map((x) => (x.id === m.id ? { ...x, is_published: !m.is_published } : x)));
      setNotice(m.is_published ? "Hidden from students." : "Published to students.");
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  // Step 1 of Restart: show who is attempting right now.
  const openRestart = async (m: MockExam) => {
    setRestartId(m.id);
    setRestartAttempts([]);
    setLoadingRestart(true);
    setError(null);
    setNotice(null);
    try {
      setRestartAttempts(await listMockAttempts(m.id));
    } catch (e) {
      setError(msg(e));
    } finally {
      setLoadingRestart(false);
    }
  };

  // Step 2 of Restart: the admin confirms after seeing the list.
  const confirmRestart = async (m: MockExam) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const n = await restartMockExam(m.id);
      setNotice(
        n === 0
          ? "Restarted. Students can start a new attempt now."
          : `Restarted. ${n} student${n === 1 ? " was" : "s were"} submitted with the answers so far. They can start a new attempt now.`
      );
      setRestartId(null);
      setRestartAttempts([]);
      if (selectedId === m.id) setAttempts(await listMockAttempts(m.id));
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (m: MockExam) => {
    if (!window.confirm(`Delete "${m.title}" with all its questions and attempts? This cannot be undone.`)) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await deleteMockExam(m.id);
      setMocks((prev) => prev.filter((x) => x.id !== m.id));
      if (selectedId === m.id) setSelectedId(null);
      setNotice("Mock exam deleted.");
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const toggleRetake = async (a: MockAttempt) => {
    if (!selected) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (a.can_reexam) {
        await revokeMockRetake(selected.id, a.student_id);
        setNotice(`Retake removed for ${a.student_name}.`);
      } else {
        await grantMockRetake(selected.id, a.student_id);
        setNotice(`${a.student_name} can now retake this mock exam.`);
      }
      setAttempts(await listMockAttempts(selected.id));
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const canGrant = (a: MockAttempt) => a.status === "submitted" && a.total > 0 && a.answered >= a.total;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Mock exams</h1>
        <p className="text-muted">
          A mock exam takes questions from all chapters of one subject. Choose the grade and subject, create the exam,
          upload its questions, then publish it.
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
              <select className={inputClass} value={grade} disabled={busy} onChange={(e) => chooseGrade(e.target.value)}>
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
                <select className={inputClass} value={streamKey} disabled={!grade || busy} onChange={(e) => chooseStream(e.target.value)}>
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
                disabled={!streamKey || busy}
                onChange={(e) => chooseSubject(e.target.value)}
              >
                <option value="">{streamKey ? "Select a subject" : "Choose a grade first"}</option>
                {subjects.map((s) => (
                  <option key={s.offeringId} value={s.offeringId}>{s.label}</option>
                ))}
              </select>
            </label>
          </Card>

          {offeringId && (
            <Card className="space-y-4">
              <h2 className="text-lg font-bold">
                {needsStream ? "4" : "3"}. New mock exam for {chosenSubject?.label}
              </h2>

              <label className="block text-sm font-semibold">
                Title
                <input
                  className={inputClass}
                  value={title}
                  maxLength={150}
                  disabled={busy}
                  placeholder="For example: Grade 10 Biology Mock 1"
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>

              <label className="block text-sm font-semibold">
                Short description (optional)
                <textarea
                  className={inputClass}
                  rows={2}
                  value={description}
                  disabled={busy}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </label>

              <label className="block text-sm font-semibold">
                Time limit (minutes)
                <input
                  className={inputClass}
                  inputMode="numeric"
                  value={duration}
                  disabled={busy}
                  onChange={(e) => setDuration(e.target.value)}
                />
              </label>

              <Button disabled={busy || title.trim().length < 2} onClick={create}>
                {busy ? "Saving…" : "Create mock exam"}
              </Button>
            </Card>
          )}

          {offeringId && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold">Mock exams for {chosenSubject?.label}</h2>

              {loadingMocks && <Spinner label="Loading mock exams" />}

              {!loadingMocks && mocks.length === 0 && (
                <EmptyState title="No mock exams yet" description="Create one above to get started." />
              )}

              {mocks.map((m) => {
                const restartOpen = restartId === m.id;
                const attempting = restartAttempts.filter((a) => a.status === "in_progress");

                return (
                  <Card key={m.id} className={`space-y-3 ${selectedId === m.id ? "border-ink" : ""}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-display text-base font-bold">{m.title}</p>
                        <p className="text-sm text-muted">
                          {m.question_count} question{m.question_count === 1 ? "" : "s"} · {m.duration_minutes} min
                        </p>
                        {m.description && <p className="mt-1 text-sm">{m.description}</p>}
                      </div>
                      <Badge tone={m.is_published ? "success" : "neutral"}>
                        {m.is_published ? "Published" : "Hidden"}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        disabled={busy}
                        onClick={() => {
                          setSelectedId(selectedId === m.id ? null : m.id);
                          clearPending();
                        }}
                      >
                        {selectedId === m.id ? "Close" : "Questions and results"}
                      </Button>
                      <Button variant="secondary" disabled={busy} onClick={() => togglePublish(m)}>
                        {m.is_published ? "Unpublish" : "Publish"}
                      </Button>
                      <Button
                        variant="secondary"
                        disabled={busy || m.question_count === 0}
                        onClick={() => (restartOpen ? setRestartId(null) : openRestart(m))}
                      >
                        {restartOpen ? "Cancel restart" : "Restart"}
                      </Button>
                      <Button variant="ghost" disabled={busy} onClick={() => remove(m)}>Delete</Button>
                    </div>

                    {restartOpen && (
                      <div className="space-y-3 rounded-lg border border-line bg-page p-3">
                        {loadingRestart && <Spinner label="Checking who is attempting" />}

                        {!loadingRestart && (
                          <>
                            {attempting.length === 0 ? (
                              <p className="text-sm">
                                Nobody is attempting this exam right now. Restarting lets every student start a new
                                attempt. Past results stay in the history.
                              </p>
                            ) : (
                              <>
                                <p className="text-sm font-semibold">
                                  {attempting.length} student{attempting.length === 1 ? " is" : "s are"} attempting now:
                                </p>
                                <ul className="space-y-1 text-sm">
                                  {attempting.map((a, i) => (
                                    <li key={`${a.student_id}-${i}`} className="flex justify-between gap-3">
                                      <span className="font-semibold">{a.student_name}</span>
                                      <span className="text-muted">{a.answered} of {a.total} answered</span>
                                    </li>
                                  ))}
                                </ul>
                                <p className="text-xs text-muted">
                                  Restarting submits their answers so far and gives them a new attempt. Their next
                                  answer will fail until they reload the page.
                                </p>
                              </>
                            )}

                            <div className="flex flex-wrap gap-2">
                              <Button disabled={busy} onClick={() => confirmRestart(m)}>
                                {busy ? "Restarting…" : "Confirm restart"}
                              </Button>
                              <Button variant="secondary" disabled={busy} onClick={() => setRestartId(null)}>
                                Cancel
                              </Button>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })}
            </section>
          )}

          {selected && (
            <Card className="space-y-4">
              <h2 className="text-lg font-bold">Upload questions for "{selected.title}"</h2>
              <p className="text-sm text-muted">
                One CSV file. Columns: Question, Option_A, Option_B, Option_C, Option_D, Correct_Answer (A, B, C or D),
                Explanation (optional). Questions can come from any chapter.
              </p>

              <input
                key={fileKey}
                type="file"
                accept=".csv,text/csv"
                disabled={busy}
                onChange={onFile}
                className="block w-full text-sm"
              />

              {pendingFatal && <p className="text-sm text-bad">{pendingFatal}</p>}

              {pending && (
                <div className="space-y-3">
                  <p className="font-semibold">
                    {pending.length} valid question{pending.length === 1 ? "" : "s"}
                    {pendingErrors.length > 0
                      ? `, ${pendingErrors.length} row${pendingErrors.length === 1 ? "" : "s"} with errors`
                      : ""}
                  </p>

                  {pendingErrors.length > 0 && (
                    <>
                      <p className="text-sm text-bad">Nothing was uploaded. Fix these rows and choose the file again.</p>
                      <ul className="max-h-60 space-y-1 overflow-y-auto rounded-lg border border-line p-3 text-sm">
                        {pendingErrors.slice(0, 100).map((er, i) => (
                          <li key={i}>
                            <span className="font-semibold">Row {er.row}:</span> {er.message}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Button disabled={busy || pendingErrors.length > 0 || pending.length === 0} onClick={uploadQuestions}>
                      {busy ? "Uploading…" : `Upload ${pending.length} question${pending.length === 1 ? "" : "s"}`}
                    </Button>
                    <Button variant="secondary" disabled={busy} onClick={clearPending}>Cancel</Button>
                  </div>
                </div>
              )}

              <div className="space-y-3 border-t border-line pt-4">
                <h3 className="font-semibold">Students</h3>

                {loadingAttempts && <Spinner label="Loading attempts" />}

                {!loadingAttempts && attempts.length === 0 && (
                  <p className="text-sm text-muted">No students have taken this mock exam yet.</p>
                )}

                {attempts.map((a, i) => (
                  <div key={`${a.student_id}-${a.attempt_number}-${i}`} className="space-y-2 rounded-lg border border-line p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold">{a.student_name}</p>
                        <p className="text-sm text-muted">
                          Attempt {a.attempt_number} · {a.status === "submitted" ? "submitted" : "in progress"} · {a.answered} of {a.total} answered
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        {a.percentage !== null && <p className="font-bold">{Math.round(a.percentage)}%</p>}
                        {a.can_reexam && <p className="text-xs font-semibold text-ok">Retake allowed</p>}
                      </div>
                    </div>

                    {(canGrant(a) || a.can_reexam) && (
                      <Button variant="secondary" disabled={busy} onClick={() => toggleRetake(a)}>
                        {a.can_reexam ? "Remove retake" : "Allow retake"}
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
