import type { Mock } from "./types";

type Props = {
  mock: Mock;
  busy: boolean;
  onUpload: (file: File) => void;
  onTogglePublish: () => void;
  onDelete: () => void;
};

export default function MockExamCard({ mock, busy, onUpload, onTogglePublish, onDelete }: Props) {
  return (
    <section className="space-y-3 rounded-md border p-4">
      <h2 className="font-semibold">{mock.title}</h2>
      <p className="text-sm">
        {mock.question_count} questions, {mock.duration_minutes} minutes,{" "}
        {mock.is_published ? "published" : "draft"}
      </p>
      <label className="block">
        Upload questions (CSV)
        <input type="file" accept=".csv,text/csv" disabled={busy} className="w-full"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUpload(file);
            e.target.value = "";
          }} />
      </label>
      <div className="flex gap-2">
        <button className="rounded-md border px-4 py-2" disabled={busy} onClick={onTogglePublish}>
          {mock.is_published ? "Unpublish" : "Publish"}
        </button>
        <button className="rounded-md border px-4 py-2" disabled={busy} onClick={onDelete}>
          Delete
        </button>
      </div>
    </section>
  );
}
