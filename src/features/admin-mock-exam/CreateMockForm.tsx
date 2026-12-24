import { useState } from "react";

type Props = {
  busy: boolean;
  onCreate: (title: string, duration: number) => Promise<boolean>;
};

export default function CreateMockForm({ busy, onCreate }: Props) {
  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState(60);

  return (
    <form
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await onCreate(title, duration)) setTitle("");
      }}
    >
      <input className="w-full rounded-md border bg-background p-3" placeholder="Exam title"
        required minLength={2} maxLength={150} value={title}
        onChange={(e) => setTitle(e.target.value)} />
      <label className="block">
        Duration in minutes
        <input type="number" min={5} max={300} value={duration}
          className="w-full rounded-md border bg-background p-3"
          onChange={(e) => setDuration(Number(e.target.value))} />
      </label>
      <button className="rounded-md border px-4 py-2" disabled={busy}>Create mock exam</button>
    </form>
  );
}
