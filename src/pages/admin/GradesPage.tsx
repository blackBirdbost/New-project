import { useCallback, useEffect, useState } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import {
  deleteStream, listGradesAndStreams, saveStream, updateGradeName,
  type GradesAndStreams,
} from "@/modules/grades/gradeService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

export default function GradesPage() {
  const [data, setData] = useState<GradesAndStreams | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Grade rename
  const [editGradeId, setEditGradeId] = useState<string | null>(null);
  const [gradeName, setGradeName] = useState("");

  // Stream form (add or rename)
  const [showStreamForm, setShowStreamForm] = useState(false);
  const [streamId, setStreamId] = useState<string | null>(null);
  const [streamName, setStreamName] = useState("");
  const [streamCode, setStreamCode] = useState("");

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await listGradesAndStreams());
    } catch (e) {
      setError(msg(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (fn: () => Promise<void>, success: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await fn();
      setNotice(success);
      await load();
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const startEditGrade = (id: string, name: string) => {
    setEditGradeId(id);
    setGradeName(name);
  };

  const saveGrade = async (id: string) => {
    await run(async () => {
      await updateGradeName(id, gradeName);
      setEditGradeId(null);
    }, "Grade name saved.");
  };

  const openNewStream = () => {
    setStreamId(null);
    setStreamName("");
    setStreamCode("");
    setShowStreamForm(true);
  };

  const openRenameStream = (id: string, code: string, name: string) => {
    setStreamId(id);
    setStreamName(name);
    setStreamCode(code);
    setShowStreamForm(true);
  };

  const closeStreamForm = () => {
    setShowStreamForm(false);
    setStreamId(null);
  };

  const submitStream = async () => {
    await run(async () => {
      await saveStream(streamId, streamCode, streamName);
      closeStreamForm();
    }, streamId ? "Stream renamed." : "Stream added.");
  };

  const removeStream = (id: string, name: string) => {
    if (!window.confirm(`Delete the stream "${name}"? This cannot be undone.`)) return;
    void run(() => deleteStream(id), "Stream deleted.");
  };

  if (loading) return <Spinner label="Loading grades and streams" />;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Grades and streams</h1>
        <p className="text-muted">
          Grades 9 to 12 are fixed. Grades 11 and 12 need a stream: Natural Science or Social Science.
        </p>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-ok">{notice}</p>}

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Grades</h2>

        {data?.grades.length === 0 && (
          <EmptyState title="No grades yet" description="Grades are created in the database." />
        )}

        {data?.grades.map((g) => (
          <Card key={g.id} className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {editGradeId === g.id ? (
                  <input
                    className={inputClass}
                    value={gradeName}
                    onChange={(e) => setGradeName(e.target.value)}
                    aria-label={`Name for grade ${g.number}`}
                  />
                ) : (
                  <p className="font-display text-lg font-bold">{g.name}</p>
                )}
                <p className="text-sm text-muted">{g.offerings} subject{g.offerings === 1 ? "" : "s"} in this grade</p>
              </div>
              <Badge tone={g.requires_stream ? "warning" : "neutral"}>
                {g.requires_stream ? "Needs a stream" : "Common subjects"}
              </Badge>
            </div>

            <div className="flex flex-wrap gap-2">
              {editGradeId === g.id ? (
                <>
                  <Button disabled={busy} onClick={() => saveGrade(g.id)}>Save</Button>
                  <Button variant="secondary" disabled={busy} onClick={() => setEditGradeId(null)}>Cancel</Button>
                </>
              ) : (
                <Button variant="secondary" disabled={busy} onClick={() => startEditGrade(g.id, g.name)}>
                  Rename
                </Button>
              )}
            </div>
          </Card>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Streams</h2>
          {!showStreamForm && (
            <Button disabled={busy} onClick={openNewStream}>Add stream</Button>
          )}
        </div>

        {showStreamForm && (
          <Card className="space-y-3">
            <p className="font-semibold">{streamId ? "Rename stream" : "New stream"}</p>

            <label className="block text-sm font-semibold">
              Name
              <input
                className={inputClass}
                value={streamName}
                placeholder="For example: Natural Science"
                onChange={(e) => setStreamName(e.target.value)}
              />
            </label>

            <label className="block text-sm font-semibold">
              Code
              <input
                className={inputClass}
                value={streamCode}
                disabled={!!streamId}
                placeholder="For example: natural_science"
                onChange={(e) => setStreamCode(e.target.value)}
              />
            </label>
            <p className="text-xs text-muted">
              {streamId
                ? "The code cannot be changed after a stream is created."
                : "Use lowercase letters and underscores only. The code cannot be changed later."}
            </p>

            <div className="flex flex-wrap gap-2">
              <Button disabled={busy} onClick={submitStream}>
                {streamId ? "Save name" : "Add stream"}
              </Button>
              <Button variant="secondary" disabled={busy} onClick={closeStreamForm}>Cancel</Button>
            </div>
          </Card>
        )}

        {data?.streams.length === 0 && !showStreamForm && (
          <EmptyState title="No streams yet" description="Add Natural Science and Social Science for grades 11 and 12." />
        )}

        {data?.streams.map((s) => (
          <Card key={s.id} className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display text-lg font-bold">{s.name}</p>
                <p className="text-sm text-muted">
                  Code: {s.code} · {s.offerings} subject{s.offerings === 1 ? "" : "s"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" disabled={busy} onClick={() => openRenameStream(s.id, s.code, s.name)}>
                Rename
              </Button>
              <Button
                variant="ghost"
                disabled={busy || s.offerings > 0}
                onClick={() => removeStream(s.id, s.name)}
              >
                Delete
              </Button>
            </div>
            {s.offerings > 0 && (
              <p className="text-xs text-muted">Used by subjects, so it cannot be deleted.</p>
            )}
          </Card>
        ))}
      </section>
    </div>
  );
}
