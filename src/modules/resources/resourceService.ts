import { supabase } from "@/integrations/supabase/client";
import type { QStatus } from "@/modules/questions/questionService";

const BUCKET = "learning-resources";
export const MAX_PDF_BYTES = 20 * 1024 * 1024;

export type ResourceType = "textbook" | "notes" | "summary" | "worksheet" | "revision" | "other";
export const resourceLabels: Record<ResourceType, string> = {
  textbook: "Textbook",
  notes: "Notes",
  summary: "Chapter summary",
  worksheet: "Worksheet",
  revision: "Revision material",
  other: "Other",
};

type One<T> = T | T[] | null;
const one = <T,>(v: One<T>): T | null => (Array.isArray(v) ? v[0] ?? null : v);

export interface ResourceRow {
  id: string;
  chapter_id: string;
  title: string;
  description: string | null;
  resource_type: ResourceType;
  file_path: string;
  file_size: number | null;
  status: QStatus;
  created_at: string;
}

export async function listResources(chapterId: string): Promise<ResourceRow[]> {
  const { data, error } = await supabase
    .from("learning_resources")
    .select("id, chapter_id, title, description, resource_type, file_path, file_size, status, created_at")
    .eq("chapter_id", chapterId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as ResourceRow[];
}

export async function uploadResource(
  chapterId: string, file: File, meta: { title: string; description: string; type: ResourceType }
): Promise<void> {
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) throw new Error("Only PDF files are allowed.");
  if (file.size > MAX_PDF_BYTES) throw new Error("The file is larger than 20 MB.");
  if (file.size === 0) throw new Error("The file is empty.");

  const path = `${chapterId}/${crypto.randomUUID()}.pdf`;
  const up = await supabase.storage.from(BUCKET).upload(path, file, { contentType: "application/pdf", upsert: false });
  if (up.error) throw new Error(up.error.message);

  const ins = await supabase.from("learning_resources").insert({
    chapter_id: chapterId,
    title: meta.title.trim(),
    description: meta.description.trim() || null,
    resource_type: meta.type,
    file_path: path,
    file_size: file.size,
    status: "draft",
  });
  if (ins.error) {
    await supabase.storage.from(BUCKET).remove([path]); // do not leave an orphan file behind
    throw new Error(ins.error.message);
  }
}

export async function updateResource(
  id: string,
  patch: Partial<{ title: string; description: string | null; resource_type: ResourceType; status: QStatus }>
): Promise<void> {
  const { error } = await supabase.from("learning_resources").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

// Short-lived link (5 minutes) to a private file
export async function signedUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 300);
  if (error || !data) throw new Error(error?.message ?? "Could not open the file.");
  return data.signedUrl;
}

export function openFile(url: string): void {
  const w = window.open(url, "_blank", "noopener");
  if (!w) window.location.href = url;
}

export const formatSize = (bytes: number | null) =>
  bytes == null ? "" : bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

// ----- Student side: the database returns only what this student may see -----
interface RawMine {
  id: string;
  title: string;
  description: string | null;
  resource_type: ResourceType;
  file_path: string;
  file_size: number | null;
  chapters: One<{ title: string; subject_offerings: One<{ subjects: One<{ name: string }> }> }>;
}

export interface MyResource {
  id: string;
  title: string;
  description: string | null;
  type: ResourceType;
  path: string;
  size: number | null;
  chapter: string;
  subject: string;
}

export async function listMyResources(): Promise<MyResource[]> {
  const { data, error } = await supabase
    .from("learning_resources")
    .select("id, title, description, resource_type, file_path, file_size, chapters(title, subject_offerings(subjects(name)))")
    .eq("status", "published")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as RawMine[]).map((r) => {
    const chapter = one(r.chapters);
    return {
      id: r.id,
      title: r.title,
      description: r.description,
      type: r.resource_type,
      path: r.file_path,
      size: r.file_size,
      chapter: chapter?.title ?? "",
      subject: one(one(chapter?.subject_offerings ?? null)?.subjects ?? null)?.name ?? "Other",
    };
  });
  }
