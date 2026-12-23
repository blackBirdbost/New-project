import { useEffect, useMemo, useState } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import { listOfferings, type Offering } from "@/modules/academics/academicsService";
import { COMMON, gradeOptions, streamOptions } from "@/modules/academics/subjectPicker";
import { listGradesAndStreams, type GradesAndStreams } from "@/modules/grades/gradeService";
import {
  deleteAnnouncement, listAdminAnnouncements, saveAnnouncement, setAnnouncementPublished,
  type AdminAnnouncement,
} from "@/modules/announcements/announcementService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

export default function AnnouncementsPage() {
  const [items, setItems] = useState<AdminAnnouncement[]>([]);
  const [places, setPlaces] = useState<GradesAndStreams | null>(null);
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [grade, setGrade] = useState("");
  const [streamKey, setStreamKey] = useState("");
  const [publishNow, setPublishNow] = useState(true);

  const load = async () => {
    const [list, grades] = await Promise.all([listAdminAnnouncements(), listGradesAndStreams()]);
    setItems(list);
    setPlaces(grades);
  };

  useEffect(() => {
    Promise.all([load(), listOfferings().then(setOfferings)])
      .catch((e) => setError(msg(e)))
      .finally(() => setLoading(false));
  }, []);

  const gradeList = useMemo(() => gradeOptions(offerings), [offerings]);
  const streamList = useMemo(() => (grade ? streamOptions(offerings, Number(grade)) : []), [offerings, grade]);
  const needsStream = Number(grade) >= 11;

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setBody("");
    setGrade("");
    setStreamKey("");
    setPublishNow(true);
  };

  const chooseGrade = (value: string) => {
    setGrade(value);
    setStreamKey(value && Number(value) <= 10 ? COMMON : "");
  };

  const startEdit = (a: AdminAnnouncement) => {
    setEditingId(a.id);
    setTitle(a.title);
    setBody(a.body);
    setGrade(String(a.grade));
    setStreamKey(a.stream ? streamList.find((s) => s.label === a.stream)?.key ?? a.stream : COMMON);
    setPublishNow(a.is_published);
    setError(null);
    setNotice(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const gradeId = places?.grades.find((g) => g.number === Number(grade))?.id ?? "";
  const streamId = needsStream
    ? places?.streams.find((s) => s.name === streamKey || s.code === streamKey)?.id ?? null
    : null;

  const canSave =
    !!gradeId &&
    title.trim().length >= 2 &&
    body.trim().length >= 2 &&
    (!needsStream || !!streamId);

  const submit = async () => {
    if (!canSave || busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await saveAnnouncement(editingId, {
        title,
        body,
        gradeId,
        streamId: needsStream ? streamId : null,
        isPublished: publishNow,
      });
      setNotice(
        editingId ? "Announcement updated." : publishNow ? "Announcement published to students." : "Saved as hidden."
      );
      resetForm();
      setItems(await listAdminAnnouncements());
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (a: AdminAnnouncement) => {
    setError(null);
    setNotice(null);
    try {
      await setAnnouncementPublished(a.id, !a.is_published);
      setItems((prev) => prev.map((x) => (x.id === a.id ? { ...x, is_published: !a.is_published } : x)));
      setNotice(a.is_published ? "Hidden from students." : "Published to students.");
    } catch (e) {
      setError(msg(e));
    }
  };

  const remove = async (a: AdminAnnouncement) => {
    if (!window.confirm(`Delete "${a.title}"? This cannot be undone.`)) return;
    setError(null);
    setNotice(null);
    try {
      await deleteAnnouncement(a.id);
      setItems((prev) => prev.filter((x) => x.id !== a.id));
    } catch (e) {
      setError(msg(e));
    }
  };

  const audience = (a: AdminAnnouncement) =>
    `Grade ${a.grade}${a.stream ? ` · ${a.stream}` : ""}`;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Announcements</h1>
        <p className="text-muted">Write news, schedules and notices. Choose who sees each one, then publish or hide it.</p>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-ok">{notice}</p>}

      {loading ? (
        <Spinner label="Loading" />
      ) : (
        <>
          <Card className="space-y-4">
            <h2 className="text-lg font-bold">{editingId ? "Edit announcement" : "New announcement"}</h2>

            <label className="block text-sm font-semibold">
              For grade
              <select className={inputClass} value={grade} onChange={(e) => chooseGrade(e.target.value)}>
                <option value="">Select a grade</option>
                {gradeList.map((g) => (
                  <option key={g} value={g}>Grade {g}</option>
                ))}
              </select>
            </label>

            {needsStream && (
              <label className="block text-sm font-semibold">
                Stream
                <select className={inputClass} value={streamKey} onChange={(e) => setStreamKey(e.target.value)}>
                  <option value="">Select a stream</option>
                  {streamList.filter((s) => s.key !== COMMON).map((s) => (
                    <option key={s.key} value={s.key}>{s.label}</option>
                  ))}
                </select>
              </label>
            )}

            <label className="block text-sm font-semibold">
              Title
              <input
                className={inputClass}
                value={title}
                maxLength={120}
                placeholder="For example: Mid exam schedule"
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>

            <label className="block text-sm font-semibold">
              Message
              <textarea
                className={inputClass}
                rows={5}
                maxLength={2000}
                value={body}
                placeholder="Write the announcement, schedule or news here."
                onChange={(e) => setBody(e.target.value)}
              />
            </label>
            <p className="text-right text-xs text-muted">{body.length} / 2000</p>

            <div>
              <p className="text-sm font-semibold">Visibility</p>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {([[true, "Publish now"], [false, "Save as hidden"]] as const).map(([value, label]) => (
                  <button
                    key={String(value)}
                    type="button"
                    aria-pressed={publishNow === value}
                    onClick={() => setPublishNow(value)}
                    className={`rounded-lg border py-2.5 text-sm font-semibold min-h-[44px] ${
                      publishNow === value ? "border-ink bg-ink text-white" : "border-line bg-white"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button disabled={!canSave || busy} onClick={submit}>
                {busy ? "Saving…" : editingId ? "Save changes" : publishNow ? "Publish" : "Save as hidden"}
              </Button>
              {editingId && (
                <Button variant="secondary" disabled={busy} onClick={resetForm}>Cancel</Button>
              )}
            </div>
          </Card>

          <section className="space-y-3">
            <h2 className="text-lg font-bold">All announcements</h2>

            {items.length === 0 && (
              <EmptyState title="Nothing posted yet" description="Announcements you write will be listed here." />
            )}

            {items.map((a) => (
              <Card key={a.id} className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{a.title}</p>
                    <p className="text-sm text-muted">{audience(a)} · {new Date(a.created_at).toLocaleDateString()}</p>
                  </div>
                  <Badge tone={a.is_published ? "success" : "neutral"}>
                    {a.is_published ? "Published" : "Hidden"}
                  </Badge>
                </div>
                <p className="whitespace-pre-line text-sm">{a.body}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button variant="secondary" onClick={() => toggle(a)}>
                    {a.is_published ? "Unpublish" : "Publish"}
                  </Button>
                  <Button variant="secondary" onClick={() => startEdit(a)}>Edit</Button>
                  <Button variant="ghost" onClick={() => remove(a)}>Delete</Button>
                </div>
              </Card>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
