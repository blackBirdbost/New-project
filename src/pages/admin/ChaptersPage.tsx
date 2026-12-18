import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ChevronDown, ChevronUp } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import {
  createChapter, getOffering, listChapters, moveChapter, setOfferingActive, updateChapter,
  type Chapter, type Offering,
} from "@/modules/academics/academicsService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

export default function ChaptersPage() {
  const { offeringId = "" } = useParams();
  const [offering, setOffering] = useState<Offering | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");

  const load = useCallback(async () => {
    try {
      const [o, c] = await Promise.all([getOffering(offeringId), listChapters(offeringId)]);
      setOffering(o);
      setChapters(c);
    } catch (e) {
      setError(msg(e));
    } finally {
      setLoading(false);
    }
  }, [offeringId]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await load();
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const active = chapters.filter((c) => !c.archived_at);
  const shown = showArchived ? chapters : active;

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const next = chapters.reduce((max, c) => Math.max(max, c.sort_order), 0) + 1;
    run(async () => {
      await createChapter(offeringId, newTitle, newDesc, next);
      setNewTitle("");
      setNewDesc("");
    });
  };

  const startEdit = (c: Chapter) => {
    setEditingId(c.id);
    setEditTitle(c.title);
    setEditDesc(c.description ?? "");
  };

  const saveEdit = (c: Chapter) => {
    if (!editTitle.trim()) return;
    run(async () => {
      await updateChapter(c.id, { title: editTitle.trim(), description: editDesc.trim() || null });
      setEditingId(null);
    });
  };

  const move = (c: Chapter, dir: -1 | 1) => {
    const i = active.findIndex((x) => x.id === c.id);
    const other = active[i + dir];
    if (other) run(() => moveChapter(c, other));
  };

  const toggleSubject = () => {
    if (!offering) return;
    const next = !offering.isActive;
    if (!next && !window.confirm("Deactivate this subject? Students will no longer see it.")) return;
    run(() => setOfferingActive(offering.id, next));
  };

  if (loading) return <Spinner label="Loading chapters" />;
  if (!offering) {
    return <EmptyState title="Subject not found" description={error ?? "This subject does not exist or you do not have access."} action={<Button to="/admin/subjects" variant="secondary">Back to subjects</Button>} />;
  }

  return (
    <div className="space-y-5">
      <Link to="/admin/subjects" className="inline-flex items-center gap-1 text-sm font-semibold text-ink">
        <ArrowLeft size={16} aria-hidden /> All subjects
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{offering.subjectName}</h1>
          <p className="text-muted">Grade {offering.grade} · {offering.stream ?? "Common"}</p>
        </div>
        <Button variant="secondary" disabled={busy} onClick={toggleSubject}>
          {offering.isActive ? "Deactivate subject" : "Activate subject"}
        </Button>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}

      <Card>
        <form onSubmit={add} className="space-y-3">
          <h2 className="text-lg font-bold">Add a chapter</h2>
          <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Chapter title" className={inputClass} />
          <textarea value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Description (optional)" rows={2} className={inputClass} />
          <Button type="submit" disabled={busy || !newTitle.trim()}>Add chapter</Button>
        </form>
      </Card>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} className="h-5 w-5" />
        Show archived chapters
      </label>

      {shown.length === 0 ? (
        <EmptyState title="No chapters yet" description="Add the first chapter above. Chapters stay hidden from students until you publish them." />
      ) : (
        <div className="space-y-3">
          {shown.map((c) => {
            const i = active.findIndex((x) => x.id === c.id);
            const isArchived = !!c.archived_at;
            return (
              <Card key={c.id} className={`space-y-3 ${isArchived ? "opacity-70" : ""}`}>
                {editingId === c.id ? (
                  <div className="space-y-2">
                    <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className={inputClass} />
                    <textarea value={editDesc} onChange={(e) => setEditDesc(e.target.value)} rows={2} className={inputClass} />
                    <div className="flex gap-2">
                      <Button disabled={busy || !editTitle.trim()} onClick={() => saveEdit(c)}>Save</Button>
                      <Button variant="secondary" onClick={() => setEditingId(null)}>Cancel</Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-display text-lg font-bold">{c.title}</p>
                        {c.description && <p className="text-sm text-muted">{c.description}</p>}
                      </div>
                      {isArchived ? <Badge tone="danger">archived</Badge> : <Badge tone={c.is_published ? "success" : "warning"}>{c.is_published ? "published" : "draft"}</Badge>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {!isArchived && (
                        <>
                          <Button variant="secondary" disabled={busy || i <= 0} onClick={() => move(c, -1)} aria-label="Move up"><ChevronUp size={18} /></Button>
                          <Button variant="secondary" disabled={busy || i >= active.length - 1} onClick={() => move(c, 1)} aria-label="Move down"><ChevronDown size={18} /></Button>
                          <Button variant="secondary" disabled={busy} onClick={() => startEdit(c)}>Edit</Button>
                          <Button disabled={busy} onClick={() => run(() => updateChapter(c.id, { is_published: !c.is_published }))}>
                            {c.is_published ? "Unpublish" : "Publish"}
                          </Button>
                        </>
                      )}
                      <Button
                        variant="ghost"
                        disabled={busy}
                        onClick={() => {
                          if (!isArchived && !window.confirm(`Archive "${c.title}"? Students will no longer see it, and history is kept.`)) return;
                          run(() => updateChapter(c.id, isArchived ? { archived_at: null } : { archived_at: new Date().toISOString(), is_published: false }));
                        }}
                      >
                        {isArchived ? "Restore" : "Archive"}
                      </Button>
                    </div>
                  </>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
        }
