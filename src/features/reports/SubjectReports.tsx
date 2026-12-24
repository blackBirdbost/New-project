import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { call, getOfferings } from "../admin-mock-exam/api";
import type { Offering } from "../admin-mock-exam/types";

function Table({ rows }: { rows: any[] }) {
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.student_id} className="overflow-x-auto rounded-md border-2 p-3">
          <p className="font-bold">{r.student_name}: Grade {r.grade_number} {r.subject_name}</p>
          <table className="w-full text-left text-sm">
            <tbody>
              {r.exams.map((e: any, i: number) => (
                <tr key={i} className="border-b">
                  <td className="py-1">{e.title}</td>
                  <td>{e.score === null ? "Not finished" : `${e.score}/${e.out_of}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="font-semibold">Total: {r.total}/100, {r.status}</p>
        </div>
      ))}
    </div>
  );
}

export function AdminReports() {
  const [list, setList] = useState<Offering[]>([]);
  const [id, setId] = useState("");
  const [rows, setRows] = useState<any[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    getOfferings()
      .then((o) => setList(o.sort((a, b) =>
        a.grades.number - b.grades.number || a.subjects.name.localeCompare(b.subjects.name))))
      .catch((e) => setMessage(e.message));
  }, []);

  async function load(offering: string, publish: boolean) {
    setId(offering);
    setRows([]);
    setMessage("");
    if (!offering) return;
    try {
      setRows(await call("subject_report", { _offering: offering, _publish: publish }));
      if (publish) setMessage("Published.");
    } catch (e: any) {
      setMessage(e.message);
    }
  }

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold">Subject results</h2>
      <select className="w-full rounded-md border-2 p-3" value={id} onChange={(e) => load(e.target.value, false)}>
        <option value="">Select grade and subject</option>
        {list.map((o) => (
          <option key={o.id} value={o.id}>
            Grade {o.grades.number}: {o.subjects.name} {o.streams?.name ?? ""}
          </option>
        ))}
      </select>
      {message && <p role="status">{message}</p>}
      {rows.length > 0 && (
        <button className="rounded-md bg-blue-600 px-4 py-3 text-white"
          onClick={() => window.confirm("Publish to students?") && load(id, true)}>
          Publish results
        </button>
      )}
      <Table rows={rows} />
    </section>
  );
}

export function StudentReports() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<any[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    (supabase as any).from("subject_reports").select("*").order("subject_name")
      .then(({ data, error }: any) => error ? setMessage(error.message) : setRows(data ?? []));
  }, []);

  async function claim(offering: string) {
    try {
      const id = await call("claim_subject_certificate", { _offering: offering });
      navigate(`/student/certificates/${id}`);
    } catch (e: any) {
      setMessage(e.message);
    }
  }

  return (
    <div className="space-y-3">
      {message && <p role="alert">{message}</p>}
      {rows.map((r) => (
        <div key={r.offering_id} className="space-y-2">
          <Table rows={[r]} />
          {r.status === "Passed" && (
            <button className="w-full rounded-md bg-blue-600 p-3 text-white" onClick={() => claim(r.offering_id)}>
              Sufficient for Certificate
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
