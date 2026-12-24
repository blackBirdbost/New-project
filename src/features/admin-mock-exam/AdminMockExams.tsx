import { useEffect, useState } from "react";
import { call, getOfferings } from "./api";
import { HEADERS, parseCsv } from "./parseCsv";
import CreateMockForm from "./CreateMockForm";
import MockExamCard from "./MockExamCard";
import type { Mock, Offering } from "./types";

const field = "w-full rounded-md border bg-background p-3";

export default function AdminMockExams() {
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [grade, setGrade] = useState("");
  const [offering, setOffering] = useState("");
  const [mocks, setMocks] = useState<Mock[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function load(id: string) {
    setMocks(id ? await call("mock_admin_list", { _offering: id }) : []);
  }

  useEffect(() => {
    getOfferings().then(setOfferings).catch((e) => setMessage(e.message));
  }, []);

  useEffect(() => {
    setMocks([]);
    load(offering).catch((e) => setMessage(e.message));
  }, [offering]);

  async function run(task: () => Promise<string>) {
    setBusy(true);
    setMessage("");
    try {
      const done = await task();
      await load(offering);
      setMessage(done);
      return true;
    } catch (e: any) {
      setMessage(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  const grades = [...new Set(offerings.map((o) => o.grades.number))].sort((a, b) => a - b);
  const subjects = offerings.filter((o) => String(o.grades.number) === grade);

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">Mock exams</h1>

      <select aria-label="Grade" className={field} value={grade} disabled={busy}
        onChange={(e) => { setGrade(e.target.value); setOffering(""); setMessage(""); }}>
        <option value="">Select grade</option>
        {grades.map((g) => <option key={g} value={g}>Grade {g}</option>)}
      </select>

      <select aria-label="Subject" className={field} value={offering} disabled={!grade || busy}
        onChange={(e) => { setOffering(e.target.value); setMessage(""); }}>
        <option value="">Select subject</option>
        {subjects.map((o) => (
          <option key={o.id} value={o.id}>
            {o.subjects.name}{o.streams ? ` (${o.streams.name})` : ""}
          </option>
        ))}
      </select>

      {message && <p role="status" className="rounded-md border p-3">{message}</p>}

      {offering && (
        <>
          <CreateMockForm busy={busy} onCreate={(title, duration) => run(async () => {
            await call("mock_admin_create", {
              _offering: offering, _title: title, _description: "", _duration: duration,
            });
            return "Created. Now upload its questions.";
          })} />

          <p className="text-sm">CSV columns: {HEADERS.join(", ")}, explanation (optional)</p>

          {mocks.map((m) => (
            <MockExamCard key={m.id} mock={m} busy={busy}
              onUpload={(file) => run(async () => {
                const rows = parseCsv(await file.text());
                const result = await call("mock_admin_import_questions", { _mock: m.id, _rows: rows });
                return `${result.added} questions uploaded.`;
              })}
              onTogglePublish={() => run(async () => {
                await call("mock_admin_set_published", { _mock: m.id, _published: !m.is_published });
                return m.is_published ? "Unpublished." : "Published.";
              })}
              onDelete={() => {
                if (!window.confirm(`Delete "${m.title}" and all its results?`)) return;
                run(async () => {
                  await call("mock_admin_delete", { _mock: m.id });
                  return "Deleted.";
                });
              }}
            />
          ))}
        </>
      )}
    </main>
  );
}
