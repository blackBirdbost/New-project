import { supabase } from "@/integrations/supabase/client";

type One<T> = T | T[] | null;
function one<T>(v: One<T>): T | null {
  return Array.isArray(v) ? v[0] ?? null : v;
}

interface RawOffering {
  id: string;
  is_active: boolean;
  subjects: One<{ code: string; name: string }>;
  grades: One<{ number: number }>;
  streams: One<{ name: string }>;
  chapters?: { count: number }[];
}

export interface Offering {
  id: string;
  isActive: boolean;
  subjectCode: string;
  subjectName: string;
  grade: number;
  stream: string | null;
  chapterCount: number;
}

export interface Chapter {
  id: string;
  offering_id: string;
  title: string;
  description: string | null;
  sort_order: number;
  is_published: boolean;
  archived_at: string | null;
}

const OFFERING_SELECT = "id, is_active, subjects(code, name), grades(number), streams(name), chapters(count)";

function mapOffering(r: RawOffering): Offering {
  return {
    id: r.id,
    isActive: r.is_active,
    subjectCode: one(r.subjects)?.code ?? "",
    subjectName: one(r.subjects)?.name ?? "Unknown subject",
    grade: one(r.grades)?.number ?? 0,
    stream: one(r.streams)?.name ?? null,
    chapterCount: r.chapters?.[0]?.count ?? 0,
  };
}

export async function listOfferings(): Promise<Offering[]> {
  const { data, error } = await supabase.from("subject_offerings").select(OFFERING_SELECT);
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as RawOffering[])
    .map(mapOffering)
    .sort((a, b) =>
      a.grade - b.grade ||
      (a.stream ?? "").localeCompare(b.stream ?? "") ||
      a.subjectName.localeCompare(b.subjectName)
    );
}

export async function getOffering(id: string): Promise<Offering | null> {
  const { data, error } = await supabase.from("subject_offerings").select(OFFERING_SELECT).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapOffering(data as unknown as RawOffering) : null;
}

export async function setOfferingActive(id: string, active: boolean): Promise<void> {
  const { error } = await supabase.from("subject_offerings").update({ is_active: active }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function listChapters(offeringId: string): Promise<Chapter[]> {
  const { data, error } = await supabase
    .from("chapters")
    .select("id, offering_id, title, description, sort_order, is_published, archived_at")
    .eq("offering_id", offeringId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as Chapter[];
}

export async function createChapter(offeringId: string, title: string, description: string, sortOrder: number): Promise<void> {
  const { error } = await supabase.from("chapters").insert({
    offering_id: offeringId,
    title: title.trim(),
    description: description.trim() || null,
    sort_order: sortOrder,
  });
  if (error) throw new Error(error.message);
}

export async function updateChapter(
  id: string,
  patch: Partial<Pick<Chapter, "title" | "description" | "is_published" | "archived_at">>
): Promise<void> {
  const { error } = await supabase.from("chapters").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

// Swap the positions of two chapters
export async function moveChapter(a: Chapter, b: Chapter): Promise<void> {
  const [r1, r2] = await Promise.all([
    supabase.from("chapters").update({ sort_order: b.sort_order }).eq("id", a.id),
    supabase.from("chapters").update({ sort_order: a.sort_order }).eq("id", b.id),
  ]);
  if (r1.error) throw new Error(r1.error.message);
  if (r2.error) throw new Error(r2.error.message);
}

// ----- Student side: the database (RLS) returns only the student's own grade and stream -----
interface RawMine {
  id: string;
  subjects: One<{ name: string }>;
  chapters?: { id: string; title: string; sort_order: number }[];
}

export interface MySubject {
  id: string;
  name: string;
  chapters: { id: string; title: string }[];
}

export async function listMySubjects(): Promise<MySubject[]> {
  const { data, error } = await supabase
    .from("subject_offerings")
    .select("id, subjects(name), chapters(id, title, sort_order)")
    .eq("is_active", true);
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as RawMine[])
    .map((r) => ({
      id: r.id,
      name: one(r.subjects)?.name ?? "Unknown subject",
      chapters: [...(r.chapters ?? [])].sort((x, y) => x.sort_order - y.sort_order).map((c) => ({ id: c.id, title: c.title })),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
