import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import { listChapters, listOfferings, type Chapter, type Offering } from "@/modules/academics/academicsService";
import {
  formatSize, listResources, openFile, resourceLabels, signedUrl, updateResource, uploadResource,
  type ResourceRow, type ResourceType,
} from "@/modules/resources/resourceService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
const tone = { draft: "warning", published: "success", archived: "danger" } as const;

export default function ResourcesPage() {
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [offeringId, setOfferingId] = useState("");
  const [chapterId, setChapterId] = useState("");
  const [items, setItems] = useState<ResourceRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<ResourceType>("notes");
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);

  const [editId, setEditId] = useState<string | null>(null);
  const [eTitle, setETitle] = useState("");
  const [eDesc, setEDesc] = useState("");
  const [eType, setEType] = useState<ResourceType>("notes");

  useEffect(() => {
    listOfferings().then(setOfferings).catch((e) => setError(msg(e)));
  }, []);

  useEffect(() => {
    setChapterId("");
    if (!offeringId) {
      setChapters([]);
      return;
    }
    listChapters(offeringId).then((c) => setChapters(c.filter((x) => !x.archived_at))).catch((e) => setError(msg(e)));
  }, [offeringId]);

  const load = async (id: string) => {
    setLoading(true);
    try {
      setItems(await listResources(id));
    } catch (e) {
      setError(msg(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (chapterId) load(chapterId);
    else setItems([]);
  }, [chapterId]);

  const groups = useMemo(() => {
    const map = new Map<string, Offering[]>();
    offerings.forEach((o) => {
      const key = `Grade ${o.grade} · ${o.stream ?? "Common"}`;
      map.set(key, [...(map.get(key) ?? []), o]);
    });
    return [...map.entries()];
  }, [offerings]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await load(chapterId);
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const onPick = (e: ChangeEvent<HTMLInputElement>) => setFile(e.target.files?.[0] ?? null);

  const upload = (e: FormEvent) => {
    e.preventDefault();
    if (!file || !title.trim()) return;
    run(async () => {
      await uploadResource(chapterId, file, { title, description, type });
      setTitle("");
      setDescription("");
      setFile(null);
      setFileKey((k) => k + 1);
    });
  };

  const preview = (r: ResourceRow) => run(async () => openFile(await signedUrl(r.file_path)));

  const startEdit = (r: ResourceRow) => {
    setEditId(r.id);
    setETitle(r.title);
    setEDesc(r.description ?? "");
    setEType(r.resource_type);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">PDF resources</h1>
        <p className="text-muted">Upload textbooks, notes, worksheets and revision material for a chapter.</p>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}

      <Card className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Subject
          <select className={inputClass} value={offeringId} onChange={(e) => setOfferingId(e.target.value)}>
            <option value="">Select a subject</option>
            {groups.map(([g, list]) => (
              <optgroup key={g} label={g}>
                {list.map((o) => <option key={o.id} value={o.id}>{o.subjectName}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold">Chapter
          <select className={inputClass} value={chapterId} disabled={!offeringId} onChange={(e) => setChapterId(e.target.value)}>
            <option value="">Select a chapter</option>
            {chapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </label>
      </Card>

      {offeringId && chapters.length === 0 && (
        <EmptyState title="No chapters in this subject" description="Add a chapter first, then upload resources to it." action={<Button to={`/admin/subjects/${offeringId}`} variant="secondary">Manage chapters</Button>} />
      )}

      {chapterId && (
        <>
          <Card>
            <form onSubmit={upload} className="space-y-3">
              <h2 className="text-lg font-bold">Upload a PDF</h2>
              <input className={inputClass} placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
              <textarea className={inputClass} rows={2} placeholder="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
              <select className={inputClass} value={type} onChange={(e) => setType(e.target.value as ResourceType)}>
                {(Object.keys(resourceLabels) as ResourceType[]).map((t) => <option key={t} value={t}>{resourceLabels[t]}</option>)}
              </select>
              <input key={fileKey} type="file" accept="application/pdf,.pdf" onChange={onPick} className="block w-full text-sm" />
              <p className="text-sm text-muted">PDF only, up to 20 MB. New uploads start as drafts and are hidden from students until you publish them.</p>
              <Button type="submit" disabled={busy || !file || !title.trim()}>{busy ? "Working" : "Upload"}</Button>
            </form>
          </Card>

          {loading ? (
            <Spinner label="Loading resources" />
          ) : items.length === 0 ? (
            <EmptyState title="No resources yet" description="Upload the first PDF for this chapter." />
          ) : (
            <div className="space-y-3">
              {items.map((r) => (
                <Card key={r.id} className="space-y-3">
                  {editId === r.id ? (
                    <div className="space-y-2">
                      <input className={inputClass} value={eTitle} onChange={(e) => setETitle(e.target.value)} />
                      <textarea className={inputClass} rows={2} value={eDesc} onChange={(e) => setEDesc(e.target.value)} />
                      <select className={inputClass} value={eType} onChange={(e) => setEType(e.target.value as ResourceType)}>
                        {(Object.keys(resourceLabels) as ResourceType[]).map((t) => <option key={t} value={t}>{resourceLabels[t]}</option>)}
                      </select>
                      <div className="flex gap-2">
                        <Button disabled={busy || !eTitle.trim()} onClick={() => run(async () => { await updateResource(r.id, { title: eTitle.trim(), description: eDesc.trim() || null, resource_type: eType }); setEditId(null); })}>Save</Button>
                        <Button variant="secondary" onClick={() => setEditId(null)}>Cancel</Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-display text-lg font-bold">{r.title}</p>
                          {r.description && <p className="text-sm text-muted">{r.description}</p>}
                          <p className="mt-1 text-sm text-muted">{resourceLabels[r.resource_type]} · {formatSize(r.file_size)} · {new Date(r.created_at).toLocaleDateString()}</p>
                        </div>
                        <Badge tone={tone[r.status]}>{r.status}</Badge>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="secondary" disabled={busy} onClick={() => preview(r)}>Open PDF</Button>
                        {r.status !== "archived" && <Button variant="secondary" disabled={busy} onClick={() => startEdit(r)}>Edit</Button>}
                        {r.status === "draft" && <Button disabled={busy} onClick={() => run(() => updateResource(r.id, { status: "published" }))}>Publish</Button>}
                        {r.status === "published" && <Button variant="secondary" disabled={busy} onClick={() => run(() => updateResource(r.id, { status: "draft" }))}>Unpublish</Button>}
                        {r.status !== "archived" ? (
                          <Button variant="ghost" disabled={busy} onClick={() => { if (window.confirm(`Archive "${r.title}"? Students will no longer see it.`)) run(() => updateResource(r.id, { status: "archived" })); }}>Archive</Button>
                        ) : (
                          <Button variant="ghost" disabled={busy} onClick={() => run(() => updateResource(r.id, { status: "draft" }))}>Restore as draft</Button>
                        )}
                      </div>
                    </>
                  )}
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
    }
