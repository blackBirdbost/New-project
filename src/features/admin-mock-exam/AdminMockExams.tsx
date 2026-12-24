import { useEffect, useState } from "react";
import { call, getOfferings } from "./api";
import { HEADERS, parseCsv } from "./parseCsv";
import CreateMockForm from "./CreateMockForm";
import MockExamCard from "./MockExamCard";
import type { Mock, Offering } from "./types";

type Row = Mock & { offering_id: string; grade: number; subject: string; stream: string | null };

const field = "w-full rounded-md border-2 bg-background p-3";

export default function AdminMockExams() {
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [grade, setGrade] = useState("");
  const [offering, setOffering] = useState("");
  const [mocks, setMocks] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function load() {
    setMocks(await call("mock_admin_list", {}));
  }

  useEffect(() => {
    getOfferings().then(setOfferings).catch((e) => setMessage(e.message));
    load().catch((e) => setMessage(e.message));
  }, []);

  async function run(task: () => Promise<string>) {
    setBusy(true);
    setMessage("");
    try {
      const done = await task();
      await load();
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
  const shown = mocks
    .filter((m) => (!grade || String(m.grade) === grade) && (!offering || m.offering_id === offering))
    .sort((a, b) => a.grade - b.grade || a.subject.localeCompare(b.subject));
  const groupName = (m: Row) => `Grade ${m.grade}: ${m.subject}${m.stream ? ` (${m.stream})` : ""}`;
  const groups = [...new Set(shown.map(groupName))];

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4 [&_button]:bg-blue-600 [&_button]:text-white">
      <h1 className="text-2xl font-bold">Mock exams</h1>

      <select aria-label="Grade" className={field} value={grade} disabled={busy}
        onChange={(e) => { setGrade(e.target.value); setOffering(""); setMessage(""); }}>
        <option value="">All grades</option>
        {grades.map((g) => <option key={g} value={g}>Grade {g}</option>)}
      </select>

      <select aria-label="Subject" className={field} value={offering} disabled={!grade || busy}
        onChange={(e) => { setOffering(e.target.value); setMessage(""); }}>
        <option value="">All subjects (pick one to create)</option>
        {subjects.map((o) => (
          <option key={o.id} value={o.id}>
            {o.subjects.name}{o.streams ? ` (${o.streams.name})` : ""}
          </option>
        ))}
      </select>

      {message && <p role="status" className="rounded-md border-2 p-3">{message}</p>}

      {offering && (
        <>
          <CreateMockForm busy={busy} onCreate={(title, duration) => run(async () => {
            await call("mock_admin_create", {
              _offering: offering, _title: title, _description: "", _duration: duration,
            });
            return "Created. Now upload its questions.";
          })} />
          <p className="text-sm">CSV columns: {HEADERS.join(", ")}, explanation (optional)</p>
        </>
      )}

      {groups.map((name) => (
        <section key={name} className="space-y-2">
          <h2 className="text-xl font-semibold">{name}</h2>
          {shown.filter((m) => groupName(m) === name).map((m) => (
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
        </section>
      ))}
    </main>
  );
}
