import { useState } from "react";
import { call } from "../admin-mock-exam/api";

export default function GiveExam({ examId }: { examId: string }) {
  const [students, setStudents] = useState<{ id: string; name: string }[] | null>(null);
  const [student, setStudent] = useState("");
  const [until, setUntil] = useState("");
  const [message, setMessage] = useState("");

  const run = (task: () => Promise<void>) => task().catch((e) => setMessage(e.message));

  return (
    <div className="space-y-2">
      <button className="rounded-md bg-blue-600 px-4 py-2 text-white"
        onClick={() => run(async () => setStudents(await call("exam_missed", { _exam: examId })))}>
        Give to student
      </button>
      {students && (
        <>
          <select className="w-full rounded-md border-2 p-3" value={student} onChange={(e) => setStudent(e.target.value)}>
            <option value="">{students.length ? "Select student" : "Nobody missed it"}</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <input type="datetime-local" aria-label="New deadline" className="w-full rounded-md border-2 p-3"
            value={until} onChange={(e) => setUntil(e.target.value)} />
          <button className="rounded-md bg-blue-600 px-4 py-2 text-white" disabled={!student || !until}
            onClick={() => run(async () => {
              await call("give_exam", { _exam: examId, _student: student, _until: new Date(until).toISOString() });
              setMessage("Given. The exam must be published.");
            })}>
            Save
          </button>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </div>
  );
}
